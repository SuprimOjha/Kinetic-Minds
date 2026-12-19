<div align="center">
  <p>
    <img src="assets/KINETIC_TRACE_Orbital_Logo.png" alt="Kinetic Trace project logo" width="800" />
  </p>

  # Kinetic Trace

  ### Trace it. Prove it. Move it

  **Catalyst 2026 Hackathon · Developed by Kinetic Minds**

  ![Status](https://img.shields.io/badge/Status-Hackathon_MVP-orange?style=for-the-badge)
  ![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
  ![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)
  ![Privacy](https://img.shields.io/badge/Reporting-Anonymous-2E8B57?style=for-the-badge)
  ![Data](https://img.shields.io/badge/Data-Synthetic-lightgrey?style=for-the-badge)
</div>
<div align="center">

      A community-driven environmental monitoring and anonymous pollution reporting platform.

---


Kinetic Trace is a civic-tech evidence workflow by Kinetic Minds for environmental observations in the Sunsari–Morang corridor. It helps residents submit a report and helps authorized reviewers organize a case file. It does not determine legal responsibility, measure pollution, or automatically send notices.

## Product workflow

1. A resident submits a Nepali/English observation, time, approximate location and optional photo.
2. Z.ai can extract structured details from text/photo and can draft a neutral notice. If the model is unavailable or fixtures are enabled, the app uses clearly labelled simulated outputs.
3. Open-Meteo provides report-time model weather where available. NASA POWER provides coarse-grid regional context with its own data date; it can lag by days.
4. TypeScript code calculates bearings, distances, upwind-cone membership and relative candidate-zone scores. The LLM does not calculate these values.
5. The application creates a case packet with approximate authority routing, nearby report context and a human verification checklist.
6. An authenticated officer reviews and verifies the case, edits the draft and explicitly approves or rejects it. Approval does not transmit the notice.
7. Public tracking exposes a privacy-reduced case view; private report details are reserved for authorized officers.

Candidate zones are leads for review, not findings or proof of responsibility. Demo industry names and seeded reports are illustrative only.

## Technology

- Next.js App Router, React, TypeScript and Tailwind CSS
- Supabase Postgres for persistent case records and Supabase Auth for officer identity
- Z.ai-compatible OpenAI client for optional vision extraction, evidence summaries and notice drafts
- Open-Meteo and NASA POWER for model/satellite weather context
- Leaflet / React Leaflet for maps
- Vitest for unit and security-helper tests
- Netlify deployment

## Local setup

Use Node.js 22 or a compatible supported Node version.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Set the variables in `.env.local`:

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SECRET_KEY` | Server-only database access key; never expose it to the browser |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable/anon key used by server-side Auth verification |
| `ZAI_API_KEY` | Server-only Z.ai API key |
| `ZAI_BASE_URL` | Z.ai API base URL |
| `ZAI_VISION_MODEL` | Vision model name |
| `ZAI_TEXT_MODEL` | Text model name |
| `USE_FIXTURES` | Set to `true` to force simulated AI outputs |
| `DEMO_OFFICER_EMAIL` | Email of the dedicated Supabase demo officer |
| `DEMO_OFFICER_PASSWORD` | Password for that demo officer, server-side only |

Do not add `NEXT_PUBLIC_` to `SUPABASE_SECRET_KEY`, `ZAI_API_KEY`, or demo account credentials. The publishable key is not a service-role credential, but this application reads it on the server for authentication.

## Supabase setup

Apply the migrations in order from **Supabase Dashboard → SQL Editor**:

1. `supabase/migrations/202612190001_create_kinetic_cases.sql`
2. `supabase/migrations/202612190002_add_operational_tables.sql`
3. `supabase/migrations/202612190003_allow_rejected_cases.sql`
4. `supabase/migrations/202612190004_server_managed_private_photos.sql`

The current application repository persists its active `CaseRecord` JSON in `public.kinetic_cases`. The normalized tables created by migration 002 are a forward-looking operational schema and are not yet the application's source of truth. No existing data should be dropped.

### Create the demo officer

1. In Supabase Auth, create a dedicated user for the judge demonstration.
2. Copy that user's Auth UUID.
3. In the SQL Editor, insert the corresponding profile:

```sql
insert into public.profiles (id, role, is_demo, display_name)
values ('AUTH_USER_UUID', 'officer', true, 'Demo Officer')
on conflict (id) do update
set role = excluded.role,
    is_demo = true,
    display_name = excluded.display_name;
```

4. Set `DEMO_OFFICER_EMAIL` and `DEMO_OFFICER_PASSWORD` in the server environment. Do not place them in client-side variables.
5. Set `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `SUPABASE_PUBLISHABLE_KEY`.
6. Deploy again and open `/admin` → **Open demo as officer**.

A demo officer is restricted by the application to records with `is_demo=true`. A non-demo officer is limited to their assigned authority when the profile has an authority ID. Administrators can access all records. Profile roles must be provisioned by a trusted project administrator; public users cannot grant themselves a role.

To provision a separate administrator, create another Supabase Auth user and insert its profile using the same pattern, but set `role='admin'`, `is_demo=false`, and optionally leave `authority_id` null for cross-authority access. Do not use the demo officer credentials for administrator access.

## Netlify environment

Configure the server environment variables listed above in Netlify Site configuration. Keep service secrets server-only. Trigger a new deployment after changing environment variables.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Dashboard and case counts |
| `/reports` | Resident report submission and follow-up |
| `/cases` | Case register |
| `/cases/[id]` | Public-safe tracking; authenticated officers see authorized review controls |
| `/map` | Report map |
| `/ledger` | Attributed public-interest facts |
| `/about` | Method, safeguards, limitations and external air-pollution sources |
| `/admin` | Officer login, case queue, analytics and guided demo |
| `/api/ledger` | Public ledger data |
| `/api/admin/session` | Current officer session |
| `/api/admin/demo-login` | Server-configured demo officer sign-in |
| `/api/admin/reset-demo` | Non-demo administrator only; deletes demo cases only |

## Demo data

The first read of an empty Supabase case register inserts the built-in 24-record demo set. It includes example cases across new, verified, notice-drafted, approved and rejected states. All seeded records have `is_demo=true`.

For an explicit idempotent seed operation, start the app and sign in as a non-demo administrator. Set a valid administrator access token in your local shell, then run:

```bash
KINETIC_TRACE_URL=http://localhost:3000 KINETIC_ADMIN_ACCESS_TOKEN=YOUR_ADMIN_ACCESS_TOKEN npm run seed
```

The seed endpoint inserts only missing demo IDs and leaves existing records unchanged. The officer demo account cannot run this operation. The admin workspace also offers a demo-only reset action; it deletes only rows with `is_demo=true`, after which the empty-register seed behavior can restore the demonstration set.

## Quality checks

```bash
npm test
npm run lint
npx --no-install tsc --noEmit
npm run build
```

GitHub Actions runs the same checks on pushes to the production-hardening branch and pull requests to main.

## REAL vs SIMULATED

| Component | Data type |
| --- | --- |
| Resident-submitted text, photo, time and location | Real user submission when provided by a resident; new Supabase-backed photos are stored in the private bucket and exposed to officers by short-lived signed URLs |
| Z.ai extraction and notice drafting | Real model output when configured; otherwise SIMULATED |
| Open-Meteo report-time weather | External model data when available; otherwise SIMULATED fallback |
| NASA POWER context | External coarse-grid satellite/model product when available; otherwise SIMULATED fallback |
| Bearing, distance, wind cone and candidate ranking | Deterministic TypeScript calculation |
| Demo reports and placeholder industry locations | DEMO / SIMULATED |
| Authority assignment | Approximate lookup against project reference data |
| Notice approval | Human officer action; approval does not send the notice |

## Known limitations before real public rollout

- The normalized `reports`, `cases`, `evidence`, `weather_snapshots`, `candidate_zones`, `notices` and `case_events` tables are not yet wired as the active write model; the app currently uses `kinetic_cases`.
- Report photos are still carried in the case JSON as compressed data URLs. The private `report-photos` bucket exists in the migration but signed upload/download URLs and a full photo lifecycle are not yet integrated.
- Browser-side photo re-encoding removes common embedded metadata as a side effect, but server-side EXIF inspection and an explicit location-consent workflow are not yet implemented.
- Submission rate limiting currently uses in-memory process state; it is not distributed across serverless instances. Add a durable rate-limit store and a honeypot/bot check before broad public launch.
- The application has no completed Playwright end-to-end suite or verified Lighthouse report yet.
- Live Supabase RLS behavior, demo-account provisioning, Netlify deployment and real-device camera/GPS behavior must be verified in the target project before collecting identifiable public reports.
- The application is a civic evidence organizer, not a laboratory, regulator, emergency service or legal finding.

## Public-interest source notes

The About page links to the World Bank's June 2025 Nepal air-pollution assessment and the University of Chicago EPIC AQLI 2025 Nepal fact sheet. These estimates concern air pollution from all sources, not factories alone.

The compliance ledger attributes its three statements to The Rising Nepal article “Over 500 industries skip air, water tests”. The article body says “May 10” but does not print a year in the article text; the site masthead date is not treated as the article publication date.

<div align="center">
  <p>
    <img src="assets/Kinetic Minds Orbital Logo.png" alt="Kinetic Minds team logo" width="800" />
    &nbsp;&nbsp;
  </p>
