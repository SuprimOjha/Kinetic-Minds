<div align="center">
<picture>
  <img src="assets/Kinetic Trace Futuristic Logo.png" alt="Kinetic Minds" width="720" />
</picture>

### Observe. Report. Protect.

**A community-driven environmental monitoring and anonymous pollution reporting platform.**


![Status](https://img.shields.io/badge/Status-Hackathon_MVP-orange?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)
![Privacy](https://img.shields.io/badge/Reporting-Anonymous-2E8B57?style=for-the-badge)
![Data](https://img.shields.io/badge/Data-Synthetic-lightgrey?style=for-the-badge)

**Catalyst 2026 Hackathon**

</div>

---

## Overview

Kinetic Trace is a community-driven environmental monitoring platform designed to bridge the gap between citizens and environmental authorities across the Sunsari–Morang Industrial Corridor, Nepal.

The platform enables individuals to anonymously capture and report suspected industrial pollution without requiring account registration or authentication.

By combining geotagged photographic observations, AI-assisted image analysis, weather information, and geographic data, Kinetic Trace aims to transform citizen observations into structured, actionable environmental reports.

The platform follows a human-in-the-loop approach, ensuring that environmental observations are reviewed and verified before any formal notice is issued to the relevant authorities.

<b> Core Objectives </b>

Empower citizens to participate in environmental monitoring.

Enable anonymous and accessible pollution reporting.

Collect location-based photographic observations.

Visualize reported pollution through interactive geographic maps.

Utilize AI-assisted analysis to support environmental assessment.

Bridge the communication gap between communities and local authorities.

Promote environmental transparency and accountability.

**Workflow**

```
Report → Vision/text extraction → Weather + geography → Authority suggestion
       → Verification checklist → Notice draft → Named human approval
```

> **Important:** A candidate-zone match on the map is *not* evidence that any facility is responsible. Scores are relative among demo points and never a probability of guilt.

---

## Supabase database setup

The application can persist complete case records in Supabase PostgreSQL. The database row keeps the original `CaseRecord` JSON intact, including the submitted observation, coordinates, language, AI extraction and simulation flags, evidence summary, weather readings and provenance, candidate zones, authority suggestion, cluster information, verification checklist, notice draft, and timeline. Indexed columns support case listing and filtering.

### 1. Apply the migration

In the Supabase Dashboard, open **SQL Editor → New query**. Copy and run:

`supabase/migrations/202612190001_create_kinetic_cases.sql`

The migration creates `public.kinetic_cases`, indexes the case metadata and JSONB record, and enables Row Level Security. It deliberately does not grant public or authenticated users direct table access.

### 2. Configure local environment

Copy `.env.example` to `.env.local` and set:

```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_ONLY_SECRET
```

Keep the service-role/secret key on the server. Never prefix it with `NEXT_PUBLIC_`, commit it, or paste it into a public issue or chat.

### 3. Configure Netlify

In **Site configuration → Environment variables**, add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, then trigger a new deployment. The application refuses to silently use filesystem storage on Netlify when these variables are missing.

### 4. Verify persistence

Submit a test report through `/reports`, then check the `kinetic_cases` table in Supabase. Open the resulting case from `/cases`, update its verification checklist, and confirm the same row's JSON record reflects the update. Demo seed records are inserted once when the connected table is empty and remain labelled as demo data.

### Storage design and access warning

This first migration stores the full case object in a JSONB column to avoid losing nested evidence fields while the MVP's model is still evolving. It also stores indexed metadata (case ID, status, coordinates, observation time, creation time, and demo flag). A future migration can split high-volume observations and uploaded images into dedicated relational tables and Supabase Storage.

The current MVP does not yet implement user sign-in or role-based access for its application API routes. RLS blocks direct table access from the public client, but server API routes still expose the application's existing read and workflow actions. Treat this as a controlled prototype: do not collect sensitive personal information or real identifiable complainant data until API authentication, authorization, and privacy controls are implemented.
