# N2 Dosage Math: Adult and Pediatric Calculations

[N1 Prerequisite: From pounds to a dose and an IV rate](ron-bio/dose-and-infusion-math.md) · [Practice in N2 Math Lab (Arcade)](../assets/arcade.html#n2-math) · [Library index](README.md) · [Topic map](topic-map.md)

**Beyond N1 · N2 Bridge Reference.** This guide extends the [N1 dosage math prerequisite](ron-bio/dose-and-infusion-math.md) to full adult, pediatric, neonatal, reconstitution, IV pump, IV gravity, IV piggyback, and IV push calculations. All medication orders, labels, reference ranges, and infusion rates below are fictional classroom examples for calculation practice. In clinical practice, always verify the active order, drug-specific limits, dilution, compatibility, monitoring, measuring-device precision, and institutional policy.

## Start with two real-world decisions

Before memorizing formulas, trace how units answer the clinical question in both an adult and a pediatric case.

### Worked example — Adult reconstitution and IV piggyback

A fictional order reads: **600 mg IV every 8 hours**, infused in a piggyback bag over **45 minutes**. The pharmacy supplies a powdered vial labeled **1.2 g**, with reconstitution directions stating that adding sterile water yields a **final total volume of 6 mL**. After drawing the dose and mixing into the piggyback, the **final total infusion volume is 120 mL**.

1. **Match the mass units first.** Convert `1.2 g` to milligrams: `1.2 g × 1,000 mg/g = 1,200 mg`.
2. **Find the reconstituted concentration.** Divide total drug by **final total volume**: `1,200 mg ÷ 6 mL = 200 mg/mL`.
3. **Calculate the syringe volume to withdraw.** `600 mg ÷ 200 mg/mL = 3 mL`. (Magnitude check: `600 mg` is half of `1,200 mg`, so `3 mL` is half of `6 mL`.)
4. **Calculate the IV pump rate (`mL/hr`).** Convert `45 min` to `0.75 hr`, or multiply by `60 min/hr`:
   `120 mL × (60 min / 1 hr) ÷ 45 min = 160 mL/hr`.
5. **Calculate the gravity drip rate (`gtt/min`) on `15 gtt/mL` tubing.**
   `120 mL × 15 gtt/mL ÷ 45 min = 40 gtt/min`.

### Worked example — Pediatric weight-based safe-range check

A child weighs **35.2 lb**. A fictional order reads **96 mg PO every 8 hours**. The drug reference lists a safe range of **12–16 mg/kg/day**. Should you give the dose?

1. **Convert weight to kilograms (keep unrounded for checks).** `35.2 lb ÷ 2.2 lb/kg = 16 kg`. (Sanity check: kilograms are smaller than pounds.)
2. **Compute the safe daily range.**
   Lower limit: `16 kg × 12 mg/kg/day = 192 mg/day`.
   Upper limit: `16 kg × 16 mg/kg/day = 256 mg/day`.
3. **Put the ordered dose on the same time basis (`mg/day`).** Every 8 hours = `3 doses/day`.
   `96 mg/dose × 3 doses/day = 288 mg/day`.
4. **Decide before drawing up anything.** `288 mg/day` exceeds the upper safe limit of `256 mg/day`. **Hold the dose and clarify the order** with the prescriber.
5. **If the prescriber revises the order to `72 mg PO every 8 hours`** (`216 mg/day`, safely inside `192–256 mg/day`) and the oral suspension is labeled **120 mg per 5 mL**:
   `72 mg × (5 mL / 120 mg) = 3 mL per dose`.
   Reverse check: `3 mL × (120 mg / 5 mL) × 3 doses/day = 216 mg/day`.

## The 6-step calculation sequence

Use the same sequence on every problem so you catch setup errors before touching a calculator:

1. **Identify the requested unit and time basis.** Are you solving for `mL/dose`, `tablets/dose`, `mg/day`, `mL/hr`, `gtt/min`, or `min and sec`?
2. **Read the available supply carefully.** Separate the **dosage strength** (e.g., `120 mg per 5 mL`), the **total bottle or vial volume**, the **formulation** (scored tablet vs. extended-release), and any **reconstitution final volume**.
3. **Convert to matching units and cancel unwanted units.** Arrange conversion factors so every unwanted unit appears once in a numerator and once in a denominator.
4. **Set up the equation cleanly.** Write units next to every number. If the remaining unit does not match the question, the setup is inverted.
5. **Calculate with unrounded intermediate values.** Keep full calculator precision through every intermediate step (including converted weights and neonatal weights) until the final answer.
6. **Apply the final rounding rule, check magnitude, and reverse-check.** Ask whether the number makes clinical sense for a real syringe, cup, or pump, then multiply backward to confirm you recover the ordered dose.

## Course rounding and notation rules

Question-specific instructions always override general conventions. Otherwise, follow these course rules:

| Calculation Type | Course Rounding Rule | Safety & Formatting Note |
| --- | --- | --- |
| Intermediate steps & safe-range checks | **Do not round** | Keep full precision; preserve all supplied neonatal weight digits |
| Halfway values (`.5`) | **Round halfway values upward** | E.g., `0.475 mL` to hundredths → `0.48 mL`; `93.75 mL/hr` to tenths → `93.8 mL/hr` |
| Oral & injectable volumes `< 1 mL` | **Nearest hundredth** (2 decimal places) | Measure in a `1 mL` tuberculin/oral syringe; include leading zero (`0.48 mL`) |
| Oral & injectable volumes `≥ 1 mL` | **Nearest tenth** (1 decimal place) | Drop trailing zeros (`2 mL`, not `2.0 mL`) |
| IV pump rates (`mL/hr`) | **Nearest tenth** | Verify pump precision for pediatric/neonatal infusions |
| IV gravity flow rates (`gtt/min`) | **Nearest whole drop** | You cannot count a fraction of a drop |
| Weight (`kg`) & weight-based doses (`mg`) | **Nearest tenth** for final reported value | Compare safe ranges using **unrounded** values first |
| IV push rate (`mL/min`) & timed interval (`mL/15 sec`, `mL/30 sec`) | **Nearest hundredth** | Rounded interval volumes are math estimates, not repeated syringe increments |
| Minimum IV push administration time | **Round UP (ceiling) to next whole second** | Never round down—shortening push time exceeds the maximum safe rate |
| Infusion completion times | **24-hour clock** (`0000`–`2359`) | Explicitly state **next day** when crossing midnight |
| Tablets | **Exact prescribed amount** | Split **only** scored, immediate-release tablets; never round to a tablet size that changes the ordered dose |
| Safe notation (ISMP / TJC) | Leading zero (`0.5`), **no trailing zero** (`5`, not `5.0`) | Write `mL`, `mcg`, and spell out **units** in full (never `U`) |

## Three calculation methods: same answer, different setup

All three standard methods are algebraically identical. Pick one primary method and use it consistently; dimensional analysis is especially reliable for multi-step pediatric and IV problems.

### Worked example — Single-step oral suspension (`90 mg` ordered; supply `150 mg per 5 mL`)

- **Desired / Have × Quantity (`D/H × Q`):**
  `90 mg ÷ 150 mg × 5 mL = 3 mL`. `D/H` gives the fraction of the available strength needed (`0.6`), multiplied by the quantity (`5 mL`).
- **Ratio and Proportion:**
  `150 mg / 5 mL = 90 mg / x mL` → `150x = 450` → `x = 3 mL`. Keep matching units in the same numerator/denominator positions.
- **Dimensional Analysis:**
  `90 mg × (5 mL / 150 mg) = 3 mL`. Milligrams cancel, leaving only `mL`.

### Worked example — Multi-step pediatric dose (`33 lb`; `12 mg/kg/day` divided `q8h`; supply `100 mg per 5 mL`)

- **Step-by-step:** `33 lb ÷ 2.2 lb/kg = 15 kg` → `15 kg × 12 mg/kg/day = 180 mg/day` → `180 mg/day ÷ 3 doses/day = 60 mg/dose` → `60 mg ÷ 100 mg × 5 mL = 3 mL/dose`.
- **Single-line Dimensional Analysis:**
  `33 lb × (1 kg / 2.2 lb) × (12 mg / 1 kg / day) × (1 day / 3 doses) × (5 mL / 100 mg) = 3 mL/dose`.
- **Reverse check:** `3 mL/dose × (100 mg / 5 mL) × 3 doses/day = 180 mg/day`; `180 mg/day ÷ 15 kg = 12 mg/kg/day`.

**Practice this skill:** [Unit & Setup Lab in Arcade](../assets/arcade.html#n2-setup)

## 1. Metric conversions and reading medication labels

Metric prefixes move by powers of `1,000`:

- **Larger unit → smaller unit (multiply by `1,000`):** `1 g = 1,000 mg`, `1 mg = 1,000 mcg`, `1 L = 1,000 mL`. Example: `0.35 g × 1,000 = 350 mg`; `0.125 mg × 1,000 = 125 mcg`.
- **Smaller unit → larger unit (divide by `1,000`):** Example: `650 mg ÷ 1,000 = 0.65 g`; `750 mL ÷ 1,000 = 0.75 L`.
- **Weight conversions:** `1 kg ≈ 2.2 lb` (`lb ÷ 2.2 = kg`; `kg × 2.2 = lb`). For infants weighed in grams, divide by `1,000` (`2,480 g ÷ 1,000 = 2.48 kg`).

**Medication label checklist before calculating:**

1. Confirm **generic and brand name** match the active order and allergy check.
2. Separate **dosage strength** (concentration per tablet, per `mL`, or per `5 mL`) from **total bottle/vial volume** (e.g., a `100 mL` bottle labeled `250 mg per 5 mL` has concentration `250 mg / 5 mL`, not `250 mg / 100 mL`).
3. Confirm **route** (oral, IM, IV, subcutaneous), **formulation** (scored vs. enteric-coated or extended-release), **expiration date**, and **reconstitution directions**.

## 2. Adult oral, injectable, and reconstitution doses

### Solid and liquid oral doses

- **Tablets:** `Ordered dose ÷ strength per tablet`. If the calculation yields `0.5 tablet`, verify that the tablet is **scored** and immediate-release. Never split enteric-coated, extended-release, or capsule formulations; clarify with pharmacy or the prescriber instead.
- **Oral liquids:** `Ordered dose ÷ available dose × available volume`. Measure small oral doses (`< 5 mL` or decimal volumes) with a calibrated oral syringe rather than a `30 mL` medicine cup.

### Parenteral (injectable) doses and syringe selection

- Match syringe precision to the final volume: use a **1 mL syringe** (calibrated in hundredths) for volumes **less than `1 mL`** (round to nearest **hundredth**), and a **3 mL syringe** (calibrated in tenths) for volumes **`1 mL` or greater** (round to nearest **tenth**).
- **Worked example (`< 1 mL`):** Order `18 mg` IM. Supply `40 mg/mL`. `18 mg ÷ 40 mg/mL = 0.45 mL` (measured in a `1 mL` syringe).
- **Worked example (`≥ 1 mL`):** Order `70 mg` IM. Supply `50 mg/mL`. `70 mg ÷ 50 mg/mL = 1.4 mL` (measured in a `3 mL` syringe).

### Powdered vial reconstitution

Dry powder displaces volume when mixed with diluent. Always read the label for the **final reconstituted volume** or the **resulting concentration** (`mg/mL`), not just the volume of diluent added.

- **Worked example:** A vial contains `800 mg` of dry powder. Label directions state that adding `3.4 mL` of sterile water yields a **final volume of `4 mL`** (`200 mg/mL`). Order: `320 mg` IM.
  1. Final concentration: `800 mg ÷ 4 mL = 200 mg/mL` (do **not** divide by `3.4 mL`).
  2. Volume to administer: `320 mg ÷ 200 mg/mL = 1.6 mL`.
  3. For a multi-dose vial, label with date, time, resulting concentration, expiration/beyond-use date, and initials per facility policy.

**Practice this skill:** [Adult & Pediatric Dose Lab in Arcade](../assets/arcade.html#n2-dosing)

## 3. Pediatric and neonatal weight-based dosing and safe ranges

Weight-based errors are high-consequence because a single decimal shift or time-basis mistake can double or triple a child’s dose.

1. **Always verify a current measured weight in kilograms.** Convert pounds by dividing by `2.2`, or infant grams by dividing by `1,000`. Keep unrounded weights during calculation and **preserve all supplied neonatal weight digits**.
2. **Distinguish `mg/kg/day` from `mg/kg/dose`.**
   - Every `6 hr` (`q6h`) = `4 doses/day`
   - Every `8 hr` (`q8h`) = `3 doses/day`
   - Every `12 hr` (`q12h`) = `2 doses/day`
3. **Compare on the same time basis before rounding.** Either convert the ordered single dose to `mg/day` to compare against a `mg/kg/day` range, or divide the daily range by doses/day to compare per dose. Also check any **maximum single dose** or **maximum daily dose**—even if a weight-based calculation falls inside the `mg/kg` range, an order exceeding the stated maximum must be **held and clarified**.
4. **Act on out-of-range orders.** If an ordered dose is **below** the therapeutic range (risk of treatment failure) or **above** the safe range / maximum limit (risk of toxicity), **hold and clarify** with the prescriber.

### Worked example — Neonatal precision (`< 1 mL`)

A newborn weighs **1.845 kg**. Order: **8 mg/kg/day divided every 12 hours**. Supply: **20 mg/mL**.

1. Daily dose (preserve all 3 weight decimal places): `1.845 kg × 8 mg/kg/day = 14.76 mg/day`.
2. Single dose (`q12h` = `2 doses/day`): `14.76 mg/day ÷ 2 = 7.38 mg/dose`.
3. Volume per dose: `7.38 mg ÷ 20 mg/mL = 0.369 mL` → round to nearest hundredth = **`0.37 mL`**.
4. Safety reflection: `0.37 mL × 20 mg/mL = 7.4 mg` (`+0.02 mg` difference). Never round a tiny neonatal dose to zero or independently bump a dose to make it easier to draw; verify syringe/pump precision and consult pharmacy or supervising faculty if a volume cannot be accurately measured.

**Practice this skill:** [Adult & Pediatric Dose Lab in Arcade](../assets/arcade.html#n2-dosing)

## 4. IV pump rates, gravity drips, and IV piggyback (IVPB)

### IV pump rates (`mL/hr`)

`Pump rate (mL/hr) = Total volume (mL) ÷ Time (hr)`
Or when time is in minutes: `Pump rate (mL/hr) = Total volume (mL) × 60 ÷ Time (min)`. Round to the **nearest tenth `mL/hr`**.

- **Sub-hour infusion example:** Infuse `150 mL` over `45 min`.
  `150 × 60 ÷ 45 = 200 mL/hr`.
  *Magnitude check:* Because `45 min` is less than `1 hour`, the hourly rate (`200 mL/hr`) **must be larger** than the bag volume (`150 mL`).
- **Multi-hour repeating decimal example:** Infuse `500 mL` over `6 hours` (`360 min`).
  `500 ÷ 6 = 83.333...` → **`83.3 mL/hr`**.

### IV gravity flow rates (`gtt/min`)

`Gravity rate (gtt/min) = Volume (mL) × Drop factor (gtt/mL) ÷ Time (min)`. Round to the **nearest whole drop (`gtt/min`)**.

- Common tubing drop factors (always verify package labeling):
  - **Macrodrip:** `10`, `15`, or `20 gtt/mL`
  - **Microdrip:** `60 gtt/mL`
- **Microdrip check:** When the drop factor is `60 gtt/mL`, the `60` in the numerator cancels the `60 min/hr` in the denominator, so **`gtt/min` equals `mL/hr`** (rounded to the nearest whole number).
- **Worked example:** Infuse `600 mL` over `4 hours` (`240 min`) using `15 gtt/mL` tubing.
  `600 × 15 ÷ 240 = 37.5` → round halfway upward → **`38 gtt/min`**.

### IV piggyback (IVPB)

Always use the **final total volume** of the piggyback bag (including medication volume if not already accounted for).

- **Worked example:** IVPB final volume `80 mL` over `40 min` with `20 gtt/mL` tubing.
  - Pump rate: `80 × 60 ÷ 40 = 120 mL/hr`.
  - Gravity rate: `80 × 20 ÷ 40 = 40 gtt/min`.

## 5. Infusion duration and 24-hour completion time

`Duration (hr) = Remaining volume (mL) ÷ Rate (mL/hr)`. Convert any decimal fraction of an hour to minutes by multiplying by `60` (`0.5 hr = 30 min`, `0.25 hr = 15 min`, `0.75 hr = 45 min`).

- **Worked example (remaining volume + next-day completion):** A `1,000 mL` bag has already infused `350 mL`. It runs at `100 mL/hr` starting at `1930`.
  1. Remaining volume: `1,000 − 350 = 650 mL`.
  2. Duration: `650 mL ÷ 100 mL/hr = 6.5 hr` = **`6 hr 30 min`**.
  3. Completion time: `1930 + 6 hr 30 min = 2600` → subtract `2400` → **`0200 next day`**.

## 6. IV push rates, timed intervals, and minimum administration time

### Even IV push volume and timed intervals

1. **Total syringe volume:** `Ordered dose (mg) ÷ Final concentration (mg/mL)`.
2. **Rate per minute (`mL/min`):** `Total volume (mL) ÷ Prescribed minutes` (round to **nearest hundredth**).
3. **Timed interval volume (`mL/15 sec` or `mL/30 sec`):** `Total volume (mL) × Interval seconds ÷ Total seconds` (round to **nearest hundredth**).

> **Safety reminder:** Rounded interval volumes are mathematical pacing estimates, not independent syringe increments to repeat blindly. Never exceed the total ordered dose, exceed the maximum permitted rate, or shorten the minimum administration time.

- **Worked example:** Order `24 mg` IV push; final syringe concentration `8 mg/mL`; administer evenly over `4 min`.
  - Total volume: `24 ÷ 8 = 3 mL`.
  - Rate per minute: `3 ÷ 4 = 0.75 mL/min`.
  - Volume per `15 sec`: `3 × 15 ÷ (4 × 60) = 45 ÷ 240 = 0.1875` → **`0.19 mL/15 sec`** (math pacing estimate).

### Minimum safe IV push administration time

`Minimum time (min) = Ordered dose (mg) ÷ Maximum permitted rate (mg/min)`.
Convert to seconds (`× 60`) and **round UP (ceiling) to the next whole second** if there is any fractional second.

- **Worked example:** Order `45 mg` IV push; final concentration `15 mg/mL`; maximum permitted rate `8 mg/min`.
  1. Volume: `45 ÷ 15 = 3 mL`.
  2. Minimum time in seconds: `45 ÷ 8 × 60 = 337.5 sec`.
  3. Round **UP** to next whole second: `338 sec` = **`5 min 38 sec`** (giving it in `5 min 37 sec` would exceed `8 mg/min`).

**Practice this skill:** [IV Pump, Gravity & Push Studio in Arcade](../assets/arcade.html#n2-iv) · [Mixed N2 Practice](../assets/arcade.html#n2-mixed)

## Frequent mistakes and the cue that exposes each one

| Frequent Mistake | Example of What Goes Wrong | Cue That Exposes It |
| --- | --- | --- |
| Confusing `mg/kg/day` with `mg/kg/dose` | Giving the full `24-hour` amount in one administration | Check the denominator of the order (`/day` vs `/dose`) and multiply your final single dose by doses/day |
| Multiplying pounds by `2.2` instead of dividing | Turning a `44 lb` child into `96.8 kg` | Kilograms must always be **less than half** the pound number |
| Shifting the metric decimal the wrong way | Converting `0.25 g` to `0.00025 mg` | Milligrams are smaller units, so the **number** of `mg` must be `1,000×` larger than `g` |
| Using diluent volume instead of final volume | Dividing `800 mg` by `3.4 mL` diluent instead of `4 mL` final volume | Re-read the reconstitution label for **final volume** or **resulting `mg/mL`** |
| Rounding intermediate weight or dose | Rounding `1.845 kg` to `1.8 kg` before multiplying | Keep full precision until the final answer; never truncate neonatal weights |
| Comparing per-dose order against per-day range | Calling `96 mg q8h` "below `192–256 mg/day`" because `96 < 192` | Match time periods (`mg/day` vs `mg/day` or `mg/dose` vs `mg/dose`) before judging safety |
| Inverting sub-hour pump time | Multiplying `150 mL × 0.75 hr` (`112.5 mL/hr`) instead of dividing | An infusion under `60 min` must run at an hourly rate **higher** than the bag volume |
| Rounding minimum IV push time down | Rounding `337.5 sec` down to `337 sec` | Any downward rounding makes the push **faster** than the maximum safe rate—always round **up** |
| Trailing zeros or missing leading zeros | Writing `.5 mL` or `5.0 mL` | Visually scan every final answer: add `0.` before decimals `< 1`, strip `.0` from whole numbers |

## Quick reference table

| Category | Key Relationship / Formula | Rounding / Format |
| --- | --- | --- |
| Mass & Volume | `1 g = 1,000 mg`; `1 mg = 1,000 mcg`; `1 L = 1,000 mL` | Exact conversion |
| Weight & Time | `1 kg ≈ 2.2 lb`; `1 kg = 1,000 g`; `1 hr = 60 min`; `1 min = 60 sec` | Report final `kg` to tenths; keep unrounded in work |
| Dosing Frequency | `q12h = 2/day`; `q8h = 3/day`; `q6h = 4/day` | Match order & range time basis |
| Dose Volume | `Ordered dose ÷ Available concentration` (or `D/H × Q`) | `< 1 mL` hundredths; `≥ 1 mL` tenths |
| Safe Range | `kg × Lower limit` to `kg × Upper limit` (+ check stated max) | Compare unrounded; hold & clarify if outside |
| IV Pump | `Volume (mL) ÷ Hours` = `Volume (mL) × 60 ÷ Minutes` | Nearest tenth `mL/hr` |
| IV Gravity | `Volume (mL) × Drop factor (gtt/mL) ÷ Minutes` | Nearest whole `gtt/min` |
| Tubing Factors | Macrodrip: `10`, `15`, `20 gtt/mL`; Microdrip: `60 gtt/mL` | Verify package label |
| Duration & Clock | `Remaining mL ÷ mL/hr`; add to start time | 24-hour clock; note **next day** if past `2400` |
| IV Push Rate & Interval | `mL/min = mL ÷ min`; `interval mL = mL × interval sec ÷ total sec` | Nearest hundredth |
| Min IV Push Time | `Ordered mg ÷ Max mg/min × 60 sec` | Round **UP** to next whole second |

## Self-check

Work each case on paper with units before opening **Show the reasoning**.

### 1. Microgram-to-milligram conversion and tablet check

A fictional order reads **375 mcg PO**. Available: **0.25 mg scored tablets**. How many tablets should you prepare?

### Show the reasoning

Convert units to match first: `375 mcg ÷ 1,000 = 0.375 mg` (or `0.25 mg × 1,000 = 250 mcg`).
Divide ordered by available: `0.375 mg ÷ 0.25 mg = 1.5 tablets` (or `375 ÷ 250 = 1.5 tablets`).
Because the tablets are **scored**, giving `1.5 tablets` delivers the exact ordered dose. Check: `1.5 × 250 mcg = 375 mcg`.

### 2. Reconstitution with final volume vs. diluent volume

A vial contains **1 g** of dry powder. Reconstitution instructions state that adding `4.2 mL` of diluent produces a **final total volume of `5 mL`**. Order: **180 mg IM**. What is the final concentration and the volume to withdraw?

### Show the reasoning

Convert `1 g = 1,000 mg`. Divide by the **final total volume** (`5 mL`, not the `4.2 mL` diluent): `1,000 mg ÷ 5 mL = 200 mg/mL`.
Calculate volume: `180 mg ÷ 200 mg/mL = 0.9 mL`.
Because `0.9 mL` is under `1 mL`, draw it in a `1 mL` syringe. (No trailing zero—write `0.9 mL`, not `0.90 mL`.)

### 3. Pediatric safe range and maximum daily cap

A child weighs **55 lb**. Order: **180 mg PO every 8 hours**. Reference range: **18–24 mg/kg/day**, with a **maximum daily dose of `500 mg/day`**. Calculate weight, weight-based safe daily range, ordered daily dose, and your nursing action.

### Show the reasoning

Weight: `55 lb ÷ 2.2 = 25 kg`.
Weight-based safe daily range: `25 × 18 = 450 mg/day` to `25 × 24 = 600 mg/day`.
Ordered daily dose (`q8h` = `3 doses/day`): `180 × 3 = 540 mg/day`.
Even though `540 mg/day` falls inside `450–600 mg/day`, it **exceeds the stated maximum of `500 mg/day`**. **Hold the dose and clarify the order** with the prescriber.

### 4. Neonatal dose with preserved weight digits

A neonate weighs **2.125 kg**. Order: **6 mg/kg/day divided every 6 hours**. Final concentration: **5 mg/mL**. Find the daily dose, single dose (`mg`), and single-dose volume (`mL`).

### Show the reasoning

Keep all three decimal places of weight:
- Daily dose: `2.125 kg × 6 mg/kg/day = 12.75 mg/day`.
- Single dose (`q6h` = `4 doses/day`): `12.75 ÷ 4 = 3.1875 mg/dose` (report to nearest tenth `3.2 mg/dose`, or hundredth `3.19 mg/dose` if requested—keep `3.1875 mg` unrounded for volume!).
- Volume per dose: `3.1875 mg ÷ 5 mg/mL = 0.6375 mL` → round to nearest hundredth = **`0.64 mL`** in a `1 mL` syringe. Verify device precision and drug-specific limits before administering.

### 5. IVPB pump and gravity rates plus completion time

An IVPB has a final volume of **125 mL** to infuse over **50 minutes**. Calculate the pump rate (`mL/hr`) and the gravity rate using **`15 gtt/mL`** tubing. Separately, a primary `1,000 mL` bag has infused `275 mL` and runs at `125 mL/hr` starting at `2015`. When will the primary bag finish?

### Show the reasoning

- **IVPB pump rate:** `125 mL × 60 ÷ 50 min = 150 mL/hr`.
- **IVPB gravity rate:** `125 mL × 15 gtt/mL ÷ 50 min = 37.5` → round halfway upward → **`38 gtt/min`**.
- **Primary bag remaining volume:** `1,000 − 275 = 725 mL`.
- **Duration:** `725 ÷ 125 = 5.8 hr` = `5 hr` + (`0.8 × 60 = 48 min`) = **`5 hr 48 min`**.
- **Completion time:** `2015 + 5 hr 48 min = 2603` → **`0203 next day`**.

### 6. IV push minimum administration time

An IV push order is **35 mg** from a syringe with a final concentration of **10 mg/mL**. The maximum permitted rate in this exercise is **6 mg/min**. Calculate the volume to withdraw and the minimum administration time in minutes and seconds.

### Show the reasoning

- **Volume:** `35 mg ÷ 10 mg/mL = 3.5 mL`.
- **Minimum time:** `35 mg ÷ 6 mg/min × 60 sec/min = 350 sec` = **`5 min 50 sec`**.
- Whenever the exact seconds include any fractional remainder—for example, `25 mg` at max `7 mg/min` yields `25 ÷ 7 × 60 = 214.29 sec`—always round **UP** (`215 sec = 3 min 35 sec`) so you never exceed the maximum permitted rate.

## Beyond this N2 guide

- For **insulin preparation, peak timing, and glycemic emergencies**, review the N1 lesson [Insulin and noninsulin medication safety](ndee/insulin-and-diabetes-medicines.md).
- Advanced critical-care protocols (such as weight-based heparin titration, `mcg/kg/min` vasoactive drips, body surface area `BSA` dosing, and pediatric maintenance fluid formulas) extend beyond this N2 dosage math scope and are covered in upper-level specialty coursework.

## Practice in the Arcade

- [Open N2 Dosage Math Lab (All 4 Modes)](../assets/arcade.html#n2-math)
- [Mode 1: Unit & Setup Lab](../assets/arcade.html#n2-setup) — Metric/weight conversions, dimensional analysis cancellation, and 24-hour clock setup
- [Mode 2: Adult & Pediatric Dose & Safety Lab](../assets/arcade.html#n2-dosing) — Oral, injectable, reconstitution, weight-based safe ranges, and hold/clarify judgment
- [Mode 3: IV Pump, Gravity, Push & IVPB Studio](../assets/arcade.html#n2-iv) — Pump rates, drop factors, completion times, and IV push pacing/minimum time
- [Mode 4: N2 Mixed Practice](../assets/arcade.html#n2-mixed) — Non-repeating mixed session across all N2 calculation skills

## Authoritative safety references

- [Institute for Safe Medication Practices (ISMP) List of Error-Prone Abbreviations, Symbols, and Dose Designations](https://www.ismp.org/recommendations/error-prone-abbreviations-list) — Leading zero, no trailing zero, and safe unit notation standards.
- [The Joint Commission Official "Do Not Use" List](https://www.jointcommission.org/resources/news-and-multimedia/fact-sheets/facts-about-do-not-use-list/) — Prohibits `U` for units, trailing zeros (`X.0 mg`), and missing leading zeros (`.X mg`).

## Related lessons

- [From pounds to a dose and an IV rate (N1 prerequisite)](ron-bio/dose-and-infusion-math.md)
- [Oral medication lab and antibiotic safety](ron-bio/oral-medication-checks.md)
- [Insulin and noninsulin medication safety](ndee/insulin-and-diabetes-medicines.md)
- [Fluid deficit, overload, and IV fluid tonicity](ndee/volume-status-and-iv-fluids.md)
