<div align="center">

<img src="public/brand-icon.png" alt="Kinetic Trace" width="72" />

# Kinetic Trace

**Environmental evidence for Koshi Province — from resident observation to human-approved bilingual notice.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue?logo=typescript)](https://www.typescriptlang.org)
[![Z.ai GLM](https://img.shields.io/badge/Z.ai-GLM%20models-0066cc)](https://z.ai)
[![Tests](https://img.shields.io/badge/tests-16%2F16-success?logo=vitest)](#quality-gates)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](./LICENSE)
[![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa)](#progressive-web-app)

[Overview](#overview) · [Features](#features) · [Quickstart](#quickstart) · [Configuration](#configuration) · [Architecture](#architecture) · [Deployment modes](#deployment-modes) · [Responsible AI](#responsible-ai)

</div>

---

## Overview

Kinetic Trace is a civic environmental-evidence platform built by **Kinetic Minds** for the Sunsari–Morang industrial corridor in Koshi Province, Nepal.

Residents submit observations with a photo, time and location. **Z.ai GLM models** structure the text and read the photo into structured facts, deterministic code ranks upwind candidate zones from real weather context, and an **authorized officer** completes a verification checklist before any bilingual (Nepali/English) public notice is approved. Nothing is published on AI output alone — the workflow is *deterministic geometry, human approval*.

## Features

| Area | What it does |
| --- | --- |
| **Report submission** | Text + camera/photo upload + GPS or map-point location + voice dictation; client-side compression; honeypot spam trap; rate limiting |
| **AI evidence structuring** | Z.ai text and vision models extract time, place, symptoms, plume colour and category; missing fields trigger bounded follow-up questions |
| **Deterministic analysis** | Open-Meteo + NASA POWER weather context, wind-bearing cone, upwind candidate ranking, 500 m / 6 h hotspot clustering |
| **Officer workspace** | HMAC-session local accounts or Supabase Auth; case queue with search, status/authority filters, status funnel, audit-trail activity feed |
| **Case review** | Photo evidence, verification checklist, editable bilingual notice draft, explicit approval, full timeline |
| **Public transparency** | Case register, environmental map, statistics page, compliance ledger — public projections never expose private details |
| **Bilingual UI** | One-tap English / नेपाली switch across all public pages |
| **Installable PWA** | Service worker, offline shell, app icons, install prompt |
| **Dark mode** | Tokenized design system with light/dark/auto themes, no flash on load |

## Screenshots

| Overview (light) | Overview (dark) |
| --- | --- |
| ![Overview light](docs/screenshots/home-light.png) | ![Overview dark](docs/screenshots/home-dark.png) |

| Statistics | Report submission |
| --- | --- |
| ![Statistics](docs/screenshots/stats.png) | ![Report form](docs/screenshots/report-form.png) |

## Quickstart

```bash
npm install
npm run build
npm start          # http://localhost:3000
```

For development:

```bash
npm run dev        # hot-reload dev server
npm test           # 16 vitest suites (model, ranking, security)
npm run lint       # eslint
```

Everything works out of the box in **sandbox mode**: reports persist to `data/cases.json`, photos to a private `data/photos/` directory, and — when no Z.ai key is present — every AI response is a clearly-labelled simulation (`simulated: true` flags appear in the UI and API).

## Configuration

Copy `.env.example` to `.env.local`. Nothing is mandatory; every subsystem degrades gracefully.

| Variable | Purpose |
| --- | --- |
| `ZAI_API_KEY` | Server-only Z.ai API key. When set, AI calls use your own credentials. |
| `ZAI_BASE_URL` | Override the Z.ai endpoint (optional). |
| `ZAI_TEXT_MODEL` / `ZAI_VISION_MODEL` | Model names (defaults ship with the app). |
| `USE_FIXTURES` | Force labelled simulation even when a key exists. |
| `SUPABASE_URL` / `SUPABASE_SECRET_KEY` | Production persistence (required on Netlify). |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Auth for officer sign-in. |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Private photo storage (required on Netlify). |
| `LOCAL_ADMIN_EMAIL` / `LOCAL_ADMIN_PASSWORD` / `LOCAL_ADMIN_NAME` | Local administrator account (self-hosted only, inert on Netlify). |
| `LOCAL_DEMO_EMAIL` / `LOCAL_DEMO_PASSWORD` / `LOCAL_DEMO_NAME` | Local demonstration officer account (self-hosted only). |
| `LOCAL_SESSION_SECRET` | HMAC secret (>= 16 chars) signing local officer session cookies. |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL used for OpenGraph metadata. |

Server-only credentials (`ZAI_API_KEY`, `SUPABASE_SECRET_KEY`, officer passwords) must never carry a `NEXT_PUBLIC_` prefix.

The AI provider chain is: **`ZAI_API_KEY` → managed gateway config (sandbox) → labelled simulation**. `GET /api/ai-status` reports which provider is live without exposing keys.

## Architecture

```mermaid
flowchart LR
    R[Resident] -->|report + photo| API["/api/analyze"]
    API -->|text + vision| Z[Z.ai GLM models]
    API -->|weather context| W[Open-Meteo / NASA POWER]
    API --> U["Deterministic upwind + cluster engine"]
    API --> S[(Supabase or local store)]
    S -->|case packet| O[Officer workspace]
    O -->|verify checklist| V[Verification]
    V -->|draft notice| N[Z.ai bilingual draft]
    N -->|explicit approval| A[Approved notice]
    A --> P[Public register / map / stats / ledger]
```

Implementation map:

```
app/
  page.tsx               Overview dashboard (counts, map, weather, workflow)
  reports/               Submission flow (camera, GPS, dictation, follow-ups)
  cases/                 Public register + case detail with audit trail
  map/                   Environmental map with category/status/date filters
  stats/                 Live public statistics
  admin/                 Officer workspace (queue, funnel, activity feed)
  ledger/                Reported public-interest facts
  offline/               PWA offline fallback
  api/                   analyze · cases · admin auth · weather · ledger · ai-status
lib/
  zai.ts                 Provider chain + vision routing (Z.ai)
  repository.ts          Supabase / local JSON persistence
  staff-auth.ts          Supabase Auth or local HMAC sessions
  storage.ts             Cloudinary or private local photo store
  upwind.ts cluster.ts authority.ts weather/ models.ts
components/              Design-system UI (tokens, chips, states, toggles)
public/sw.js             Service worker (offline shell)
```

## Deployment modes

| | **Netlify (production)** | **Self-hosted / sandbox** |
| --- | --- | --- |
| AI | `ZAI_API_KEY` or labelled simulation | API key, managed config, or simulation |
| Storage | Supabase **required** | Local `data/cases.json` (auto-seeded) |
| Photos | Cloudinary **required** | Private `data/photos/`, served only via the authenticated officer route |
| Officer auth | Supabase Auth **required** | Supabase Auth **or** local officer accounts |

Managed serverless platforms have read-only filesystems, so the local store and local accounts deliberately refuse to activate when `NETLIFY=true` — misconfiguration fails loudly with clear messages instead of silently losing data.

## Progressive Web App

- `app/manifest.ts` ships installable metadata with maskable icons.
- `public/sw.js` caches the shell and static assets, serves an offline page for navigations when the network drops, and never caches `/api/*` (evidence must be fresh).
- The install button appears in the mobile menu when the browser offers installation.

## Quality gates

```bash
npm test        # 16/16 passing — ranking, repository, security suites
npm run lint    # eslint clean
npx tsc --noEmit  # strict TypeScript, zero errors
npm run build   # production build, zero errors
```

End-to-end verified with live Z.ai models: photo report → structured extraction (`plume_color`, confidence 0.9) → officer verification → bilingual notice draft → approval → public projection with no private-data leakage. Anonymous photo access returns 404; authenticated access streams the exact original bytes.

## Responsible AI

- AI output is **suggestion only**: every case requires human verification with a full checklist before any notice is drafted.
- Notices are neutral: they never name or accuse an industry; candidate zones are analytic context, *not findings*.
- Simulation is always labelled (`simulated: true` in API responses, visible badges in UI).
- Weather and geographic context are modelled and uncertain; the UI states this wherever such data appears.
- Public views expose case IDs, places at district granularity and status only — never submitter identities, raw photos or contact details.

## License

[MIT](./LICENSE) © Kinetic Minds
