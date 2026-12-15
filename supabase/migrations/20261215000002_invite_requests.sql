-- Nursing Study Hub: Owner-reviewed invite request queue
-- Apply AFTER 20261211000001_student_study_activity.sql and 20261215000001_bind_study_account.sql.
--
-- Security model:
--   - public.invite_requests has RLS enabled and ALL table privileges revoked from
--     public, anon, and authenticated. Browser clients can NEVER read, list, update,
--     or delete invite requests; only the project owner (Supabase Dashboard / service role)
--     can review them.
--   - Browser clients submit requests exclusively through public.submit_invite_request(),
--     a narrow SECURITY DEFINER RPC with fixed search_path, honeypot filtering, strict
--     length/email validation, per-email 10-minute cooldown deduplication, and a global
--     10-minute burst cap.

begin;

create table if not exists public.invite_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text not null check (char_length(email) between 5 and 254),
  note text not null default '' check (char_length(note) <= 300),
  status text not null default 'pending' check (status in ('pending', 'invited', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists invite_requests_pending_email_idx
  on public.invite_requests (lower(email))
  where status = 'pending';

create index if not exists invite_requests_updated_at_idx
  on public.invite_requests (updated_at desc);

alter table public.invite_requests enable row level security;

revoke all on table public.invite_requests from public, anon, authenticated;

create or replace function public.submit_invite_request(
  p_full_name text,
  p_email text,
  p_note text default '',
  p_website text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text := btrim(coalesce(p_full_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_note text := btrim(coalesce(p_note, ''));
  v_honeypot text := btrim(coalesce(p_website, ''));
  v_existing public.invite_requests%rowtype;
  v_recent_count integer := 0;
begin
  -- Honeypot field: silently succeed without storing bot submissions.
  if v_honeypot <> '' then
    return jsonb_build_object('ok', true);
  end if;

  if v_name = '' or char_length(v_name) > 120 then
    raise exception 'Please enter your full name (1 to 120 characters).' using errcode = '22023';
  end if;

  if v_email = '' or char_length(v_email) > 254
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Please enter a valid email address.' using errcode = '22023';
  end if;

  if char_length(v_note) > 300 then
    raise exception 'Please keep your note under 300 characters.' using errcode = '22023';
  end if;

  -- Per-email 10-minute cooldown (anti-spam & anti-enumeration).
  select *
    into v_existing
    from public.invite_requests
   where lower(email) = v_email
   order by updated_at desc
   limit 1;

  if found and v_existing.updated_at > now() - interval '10 minutes' then
    return jsonb_build_object('ok', true, 'deduplicated', true);
  end if;

  -- Global 10-minute burst cap to protect against automated flooding.
  select count(*)
    into v_recent_count
    from public.invite_requests
   where updated_at > now() - interval '10 minutes';

  if v_recent_count >= 30 then
    raise exception 'Too many invite requests right now. Please try again in a few minutes.' using errcode = 'P0001';
  end if;

  insert into public.invite_requests (full_name, email, note, status, created_at, updated_at)
  values (v_name, v_email, v_note, 'pending', now(), now())
  on conflict (lower(email)) where status = 'pending'
  do update set
    full_name = excluded.full_name,
    note = case when excluded.note <> '' then excluded.note else public.invite_requests.note end,
    updated_at = now();

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.submit_invite_request(text, text, text, text) from public;
grant execute on function public.submit_invite_request(text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';

commit;
