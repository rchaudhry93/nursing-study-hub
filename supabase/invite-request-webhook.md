# Invite Request Queue & Optional Email Alerts

## 1. Apply the migration
Run `supabase/migrations/20261215000002_invite_requests.sql` in the Supabase SQL Editor (after `20261211000001_student_study_activity.sql` and `20261215000001_bind_study_account.sql`).

## 2. Reviewing & approving requests
- Open **Supabase Dashboard → Table Editor → `invite_requests`** (filter `status = pending`).
- To approve a student:
  1. Go to **Authentication → Users → Invite user** and send an invite to their `email`.
  2. Mark their `invite_requests` row `status = 'invited'` (or `'declined'` if not in your cohort).
- Browser clients cannot read `invite_requests` (RLS enabled, all table grants revoked from `anon` and `authenticated`).

## 3. Optional automatic email alert to you
Because every new student request inserts a row into `public.invite_requests`:
1. In **Supabase Dashboard → Database → Webhooks**, create a webhook on table `public.invite_requests` for event `INSERT`.
2. Point it at a tiny Supabase Edge Function (or Make/Zapier/Brevo webhook) that emails your address with `record.full_name`, `record.email`, and `record.note`.
3. Never place your personal email address or SMTP/API keys in `assets/supabase-config.js` or any browser HTML/JS file.
