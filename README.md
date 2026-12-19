<div align="center">
  <p>
    <img src="assets/KINETIC_TRACE_Orbital_Logo.png" alt="Kinetic Trace project logo" width="800" />
  </p>

  # Kinetic Trace

  ### Trace it. Prove it. Move it.

  **Catalyst 2026 Hackathon | Developed by Kinetic Minds**

  ![Status](https://img.shields.io/badge/Status-Hackathon_MVP-orange?style=for-the-badge)
  ![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
  ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
  ![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
  ![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)
  ![Privacy](https://img.shields.io/badge/Reporting-Anonymous-2E8B57?style=for-the-badge)
  ![Data](https://img.shields.io/badge/Data-Synthetic-lightgrey?style=for-the-badge)

  **A community-driven environmental monitoring and anonymous pollution reporting platform.**
</div>

---

## Table of Contents

1. [Overview](#overview)
2. [The Core Problem](#1-the-core-problem)
3. [Proposed Technical Solution](#2-proposed-technical-solution)
4. [Architecture and Implementation Strategy](#3-architecture-and-implementation-strategy)
5. [Demonstrations and Key Measurable Results](#4-demonstrations-and-key-measurable-results)
6. [Key Learnings and Future Improvements](#5-key-learnings-and-future-improvements)
7. [Getting Started](#getting-started)
8. [Reference](#reference)

---

## Overview

Kinetic Trace is a civic-tech evidence workflow for environmental observations in the Sunsari-Morang corridor of Nepal. It helps residents submit a pollution report and helps authorized reviewers organize that report into a structured case file.

The system is deliberately scoped. It does not determine legal responsibility, measure pollution, or automatically send notices. Its purpose is to turn scattered, informal observations into reviewable evidence, and to keep a human officer in control of every consequential decision.

Repository: https://github.com/SuprimOjha/Kinetic-Minds.git

---

## 1. The Core Problem

Residents who notice smoke, odor, discharge or other environmental harm near industrial areas have no reliable, low-risk way to turn that observation into something an authority can act on. Three gaps compound each other:

**Reports are unstructured and hard to verify.** A verbal complaint or a social media post rarely includes a timestamp, a precise location, weather conditions or any context that lets a reviewer judge whether a nearby source is plausible.

**Reporting carries personal risk.** In close-knit communities near industrial employers, residents are reluctant to file complaints under their own names. Without anonymity, many observations are never recorded at all.

**Public-interest signals are not connected to individual cases.** Published reporting indicates compliance gaps in environmental testing across the industrial sector, and national assessments describe air pollution as a serious public health issue. Neither connects to a specific neighborhood complaint, so authorities see no case-level evidence trail.

The result is a gap between what residents observe and what an officer can verify. Kinetic Trace targets that gap, not enforcement itself.

---

## 2. Proposed Technical Solution

Kinetic Trace converts a resident observation into an officer-ready case packet through a seven-step workflow in which each step has a clearly defined owner: the resident, an external data source, deterministic code, a language model, or a human officer.

| Step | What happens | Owner |
| --- | --- | --- |
| 1 | A resident submits a Nepali or English observation, time, approximate location and optional photo | Resident |
| 2 | Structured details are extracted from text and photo, and a neutral notice is drafted | Z.ai model, or labelled simulation |
| 3 | Report-time weather and coarse regional satellite context are attached | Open-Meteo, NASA POWER |
| 4 | Bearings, distances, upwind-cone membership and relative candidate-zone scores are computed | Deterministic TypeScript |
| 5 | A case packet is assembled with approximate authority routing, nearby report context and a verification checklist | Application |
| 6 | An authenticated officer verifies the case, edits the draft and explicitly approves or rejects it | Human officer |
| 7 | A privacy-reduced public tracking view is exposed; private details stay with authorized officers | Application |

### Design principles

**Separate language from arithmetic.** The language model extracts and drafts. It never calculates bearings, distances or rankings. Every geospatial value is produced by testable TypeScript, so the same input always produces the same output.

**Candidate zones are leads, not findings.** The interface and the data model consistently describe ranked zones as items for review, never as proof of responsibility.

**Human approval is mandatory and does not transmit.** Approving a notice records an officer decision. It does not send anything. This is a deliberate safeguard against automated accusation.

**Be explicit about what is real and what is simulated.** Every external or generated component is labelled by data type, and fallbacks are visibly marked rather than silently substituted (see [Real vs Simulated](#real-vs-simulated)).

---

## 3. Architecture and Implementation Strategy

### System architecture

```mermaid
flowchart TD
    R[Resident report<br/>text, time, location, optional photo] --> API[Next.js API routes]
    API --> AI[Z.ai extraction<br/>text and vision]
    API --> WX[Open-Meteo<br/>report-time weather]
    API --> NP[NASA POWER<br/>regional context]
    AI --> GEO
    WX --> GEO
    NP --> GEO
    GEO[Deterministic TypeScript engine<br/>bearing, distance, upwind cone, ranking] --> PKT[Case packet builder<br/>authority routing, nearby reports, checklist]
    PKT --> DB[(Supabase Postgres<br/>kinetic_cases)]
    DB --> PUB[Public tracking view<br/>privacy-reduced]
    DB --> OFF[Officer workspace<br/>Supabase Auth, role-gated]
    OFF --> DEC{Verify, edit,<br/>approve or reject}
    DEC --> DB
```

### Technology stack

| Layer | Choice | Rationale |
| --- | --- | --- |
| Framework | Next.js App Router, React, TypeScript, Tailwind CSS | Server-side API routes keep secrets off the client; typed code supports the geospatial logic |
| Persistence | Supabase Postgres | Durable case records with row-level security |
| Identity | Supabase Auth | Officer sign-in with server-side verification and role profiles |
| AI | Z.ai through an OpenAI-compatible client | Optional vision extraction, evidence summaries and notice drafts |
| Context data | Open-Meteo, NASA POWER | Model-based weather and coarse-grid satellite context |
| Maps | Leaflet, React Leaflet | Lightweight report and candidate-zone visualization |
| Testing | Vitest | Unit tests and security-helper tests |
| Deployment | Netlify | Straightforward environment-variable management |

### Implementation strategy

**1. Keep the geospatial core deterministic and independently testable.**
Bearing, distance and upwind-cone calculations are isolated in TypeScript modules with no model dependency. This is the part of the system that has to be right, so it is the part that is covered by unit tests rather than by prompt engineering.

**2. Degrade gracefully, and say so.**
If the Z.ai model is unavailable, or the `USE_FIXTURES` flag is set, the application produces clearly labelled simulated outputs instead of failing. The same applies to Open-Meteo and NASA POWER. This keeps the demonstration reliable without ever presenting simulated data as real.

**3. Enforce access control on the server, not in the interface.**
Roles are provisioned by a trusted administrator, never self-assigned. Access rules are applied in application code and database policy:

- A demo officer can only reach records where `is_demo = true`.
- A non-demo officer is limited to the authority on their profile.
- An administrator can access all records.
- Server-only credentials (`SUPABASE_SECRET_KEY`, `ZAI_API_KEY`, demo credentials) are never exposed with a `NEXT_PUBLIC_` prefix.

**4. Protect resident privacy by default.**
Reporting is anonymous. The public case view is a privacy-reduced projection of the private record. New Supabase-backed photos are stored in a private bucket and exposed to officers only through short-lived signed URLs. Browser-side re-encoding also removes common embedded metadata.

**5. Ship the schema incrementally.**
Database changes are applied as four ordered migrations. The active write model is a single `kinetic_cases` table holding the case record as JSON, chosen to move quickly in a hackathon. A normalized operational schema (reports, cases, evidence, weather snapshots, candidate zones, notices, case events) was created in advance as the forward-looking target, without dropping or rewriting any existing data.

### Data model summary

| Table | Status |
| --- | --- |
| `kinetic_cases` | Active source of truth (`CaseRecord` JSON) |
| `profiles` | Active; role, demo flag, authority assignment |
| `reports`, `cases`, `evidence`, `weather_snapshots`, `candidate_zones`, `notices`, `case_events` | Created, not yet wired as the write model |

### Quality gates

Every push and pull request runs the same four checks:

```bash
npm test
npm run lint
npx --no-install tsc --noEmit
npm run build
```

---

## 4. Demonstrations and Key Measurable Results

### Guided demonstration

The `/admin` workspace includes a guided demo. A reviewer can sign in as a dedicated demo officer with one click and walk a case through the full lifecycle: review the packet, check the candidate zones against the map, edit the drafted notice, and approve or reject it. Demo access is restricted by the application to synthetic records, so a live demonstration cannot touch real data.

### Measurable results

The figures below are taken directly from the repository and can be verified by inspection.

| Measure | Result |
| --- | --- |
| Seeded demonstration cases | 24 records spanning new, verified, notice-drafted, approved and rejected states |
| Case lifecycle states covered by seed data | 5 |
| Ordered database migrations | 4 |
| Application routes (pages and API) | 8 pages and 4 API endpoints |
| External data integrations | 3 (Z.ai, Open-Meteo, NASA POWER), each with a labelled fallback |
| Role tiers enforced | 3 (public, officer, administrator), plus a restricted demo-officer scope |
| Automated checks in CI | 4 (tests, lint, type check, build) |
| Seeding behavior | Idempotent; inserts only missing demo IDs and leaves existing records unchanged |
| Demo reset scope | Deletes only rows with `is_demo = true` |
| Calculation determinism | 100 percent of bearing, distance, cone and ranking values computed in code, none by the model |

### Real vs Simulated

| Component | Data type |
| --- | --- |
| Resident-submitted text, photo, time and location | Real user submission when provided; new Supabase-backed photos are stored in a private bucket and exposed to officers by short-lived signed URLs |
| Z.ai extraction and notice drafting | Real model output when configured; otherwise SIMULATED |
| Open-Meteo report-time weather | External model data when available; otherwise SIMULATED fallback |
| NASA POWER context | External coarse-grid satellite and model product when available; otherwise SIMULATED fallback |
| Bearing, distance, wind cone and candidate ranking | Deterministic TypeScript calculation |
| Demo reports and placeholder industry locations | DEMO / SIMULATED |
| Authority assignment | Approximate lookup against project reference data |
| Notice approval | Human officer action; approval does not send the notice |

### Impact

Kinetic Trace shows that an anonymous observation can become a structured, reviewable case file with weather context, geospatial reasoning and a clear audit trail, without handing any consequential decision to an automated system. The public-interest ledger and About page link each case-level workflow back to attributed sources, including the World Bank's June 2025 Nepal air-pollution assessment and the University of Chicago EPIC AQLI 2025 Nepal fact sheet.

---

## 5. Key Learnings and Future Improvements

### What the project taught us

**Trust is a feature, not a disclaimer.** Labelling every output as real, simulated or deterministic, and refusing to present candidate zones as findings, shaped the data model and the interface rather than being added at the end.

**Language models belong at the edges.** Using a model to read messy human input and draft prose, while keeping all measurable logic in typed, tested code, made the system easier to test and easier to defend.

**Privacy and access control are architectural.** Retrofitting anonymity, role separation and private photo storage is far harder than designing them in. Provisioning roles through a trusted administrator, and never through the client, removed an entire class of risk.

**Fallbacks make demonstrations honest.** Explicit simulated modes allowed the product to be shown reliably without overstating what was live.

### Known limitations before a real public rollout

- The normalized tables are not yet the active write model; the application currently uses `kinetic_cases`.
- Report photos are still carried in the case JSON as compressed data URLs. The private `report-photos` bucket exists in the migration, but signed upload and download URLs and a full photo lifecycle are not yet integrated.
- Server-side EXIF inspection and an explicit location-consent workflow are not yet implemented.
- Submission rate limiting uses in-memory process state and is not distributed across serverless instances.
- There is no completed Playwright end-to-end suite and no verified Lighthouse report yet.
- Live Supabase RLS behavior, demo-account provisioning, Netlify deployment and real-device camera and GPS behavior must be verified in the target project before collecting identifiable public reports.
- The application is a civic evidence organizer. It is not a laboratory, regulator, emergency service or legal finding.

### Roadmap

| Priority | Improvement | Purpose |
| --- | --- | --- |
| High | Migrate the write model to the normalized operational schema | Queryable evidence, weather snapshots and audit events |
| High | Durable, distributed rate limiting with a honeypot or bot check | Abuse resistance on serverless infrastructure |
| High | Complete the signed-URL photo lifecycle and server-side EXIF inspection | Stronger privacy for photographic evidence |
| High | Explicit location-consent workflow | Informed, revocable sharing of location data |
| Medium | Playwright end-to-end suite and Lighthouse budget in CI | Regression protection and accessibility and performance verification |
| Medium | Verified RLS policies and deployment checks in the target Supabase project | Confidence before collecting identifiable reports |
| Medium | Integration with ground-based air-quality monitoring where available | Complement coarse-grid satellite context with measured data |
| Longer term | Pilot with a real authority workflow and officer feedback | Validate that case packets reduce review time |

---

## Getting Started

### Prerequisites

Node.js 22 or a compatible supported version.

### Local setup

```bash
git clone https://github.com/SuprimOjha/Kinetic-Minds.git
cd Kinetic-Minds
npm ci
cp .env.example .env.local
npm run dev
```

### Environment variables

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SECRET_KEY` | Server-only database access key; never expose it to the browser |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key used by server-side Auth verification |
| `ZAI_API_KEY` | Server-only Z.ai API key |
| `ZAI_BASE_URL` | Z.ai API base URL |
| `ZAI_VISION_MODEL` | Vision model name |
| `ZAI_TEXT_MODEL` | Text model name |
| `USE_FIXTURES` | Set to `true` to force simulated AI outputs |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud for private report photos (required on Netlify) |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret; server-only |
| `LOCAL_ADMIN_EMAIL` | Local officer mode: administrator email (self-hosted only) |
| `LOCAL_ADMIN_PASSWORD` | Local administrator password; server-only |
| `LOCAL_ADMIN_NAME` | Display name for the local administrator |
| `LOCAL_DEMO_EMAIL` | Local demo officer email (self-hosted only) |
| `LOCAL_DEMO_PASSWORD` | Local demo officer password; server-only |
| `LOCAL_DEMO_NAME` | Display name for the local demo officer |
| `LOCAL_SESSION_SECRET` | HMAC secret (>= 16 chars) signing local officer session cookies |
| `DEMO_OFFICER_EMAIL` | Email of the dedicated Supabase demo officer |
| `DEMO_OFFICER_PASSWORD` | Password for that demo officer, server-side only |

Do not add `NEXT_PUBLIC_` to `SUPABASE_SECRET_KEY`, `ZAI_API_KEY` or the demo account credentials. The publishable key is not a service-role credential, but this application reads it on the server for authentication.

### Z.ai provider priority

The server picks its Z.ai provider in this order, so the same code runs in a
managed cloud deployment and in a self-hosted or sandboxed environment:

1. **`ZAI_API_KEY`** (recommended for production): the operator's own key is
   used against `ZAI_BASE_URL` through the OpenAI-compatible client.
2. **Managed gateway config**: when `ZAI_API_KEY` is empty, the server looks for
   a `.z-ai-config` JSON file (`{"baseUrl": "...", "apiKey": "..."}`) in the
   project directory, the home directory, or `/etc` — the same file that
   `z-ai-web-dev-sdk` reads. Text requests go to `/chat/completions`; requests
   carrying an image go to `/chat/completions/vision`.
3. **Labelled simulation**: when neither is configured (or `USE_FIXTURES=true`),
   extraction, summaries and notices fall back to the clearly marked
   SIMULATED fixtures, exactly as before.

`GET /api/ai-status` reports which provider is live (never any key material).

### Deployment modes

| Mode | AI | Case storage | Photos | Officer sign-in |
| --- | --- | --- | --- | --- |
| Production (Netlify) | `ZAI_API_KEY` or simulation | Supabase (required) | Cloudinary (required) | Supabase Auth (required) |
| Self-hosted / sandbox | `ZAI_API_KEY`, managed config, or simulation | Local `data/cases.json`, auto-seeded | Private `data/photos/` served only via the officer photo route | Supabase Auth, or local officer accounts |

The local fallbacks (local officer accounts, local photo store) are never
active when `NETLIFY=true`; managed deployments keep requiring Supabase and
Cloudinary exactly as before.

### Supabase setup

Apply the migrations in order from **Supabase Dashboard, SQL Editor**:

1. `supabase/migrations/202612190001_create_kinetic_cases.sql`
2. `supabase/migrations/202612190002_add_operational_tables.sql`
3. `supabase/migrations/202612190003_allow_rejected_cases.sql`
4. `supabase/migrations/202612190004_server_managed_private_photos.sql`

The application persists its active `CaseRecord` JSON in `public.kinetic_cases`. The normalized tables created by migration 002 are a forward-looking operational schema and are not yet the application's source of truth. No existing data is dropped.

### Create the demo officer

1. In Supabase Auth, create a dedicated user for the demonstration.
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

4. Set `DEMO_OFFICER_EMAIL` and `DEMO_OFFICER_PASSWORD` in the server environment.
5. Set `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `SUPABASE_PUBLISHABLE_KEY`.
6. Deploy again and open `/admin`, then choose **Open demo as officer**.

To provision a separate administrator, create another Supabase Auth user and insert its profile with `role='admin'`, `is_demo=false`, and optionally a null `authority_id` for cross-authority access. Do not use the demo officer credentials for administrator access.

### Netlify deployment

Configure the server environment variables above in Netlify Site configuration. Keep service secrets server-only, and trigger a new deployment after changing any environment variable.

### Demo data

The first read of an empty Supabase case register inserts the built-in 24-record demo set. All seeded records have `is_demo=true`.

For an explicit idempotent seed, start the app, sign in as a non-demo administrator, and run:

```bash
KINETIC_TRACE_URL=http://localhost:3000 KINETIC_ADMIN_ACCESS_TOKEN=YOUR_ADMIN_ACCESS_TOKEN npm run seed
```

The seed endpoint inserts only missing demo IDs and leaves existing records unchanged. The officer demo account cannot run this operation.

---

## Reference

### Routes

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
| `/api/ai-status` | Which Z.ai provider is live (no key material) |
| `/api/admin/session` | Current officer session |
| `/api/admin/demo-login` | Server-configured demo officer sign-in |
| `/api/admin/reset-demo` | Non-demo administrator only; deletes demo cases only |

### Public-interest source notes

The About page links to the World Bank's June 2025 Nepal air-pollution assessment and the University of Chicago EPIC AQLI 2025 Nepal fact sheet. These estimates concern air pollution from all sources, not factories alone.

The compliance ledger attributes its three statements to The Rising Nepal article "Over 500 industries skip air, water tests". The article body says "May 10" but does not print a year in the article text; the site masthead date is not treated as the article publication date.

---

<div align="center">
  <p>
    <img src="assets/Kinetic Minds Orbital Logo.png" alt="Kinetic Minds team logo" width="800" />
  </p>

  **Kinetic Minds | Catalyst 2026 Hackathon**
</div>
