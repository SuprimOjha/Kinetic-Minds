## Supabase database setup

The application can persist complete case records in Supabase PostgreSQL. The database row keeps the original `CaseRecord` JSON intact, including the submitted observation, coordinates, language, AI extraction and simulation flags, evidence summary, weather readings and provenance, candidate zones, authority suggestion, cluster information, verification checklist, notice draft, and timeline. Indexed columns support case listing and filtering.

### 1. Apply the migration

In the Supabase Dashboard, open **SQL Editor → New query**. Copy and run:

`supabase/migrations/202612190001_create_kinetic_cases.sql`

The migration creates `public.kinetic_cases`, indexes the case metadata and JSONB record, and enables Row Level Security. It deliberately does not grant public or authenticated users direct table access.

### 2. Create a Supabase secret API key

In your Supabase project, open **Project Settings → API Keys → Publishable and secret API keys**. Create a secret key if one does not exist, then copy the server-side key beginning with `sb_secret_`. Supabase's newer secret keys replace the legacy `service_role` key for server-side use.

### 3. Configure local environment

Copy `.env.example` to `.env.local` and set:

```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SECRET_KEY=sb_secret_YOUR_SERVER_ONLY_SECRET
```

Keep the secret key on the server. Never prefix it with `NEXT_PUBLIC_`, commit it, or paste it into a public issue or chat. The application still supports the legacy `SUPABASE_SERVICE_ROLE_KEY` variable for existing deployments, but new setups should use `SUPABASE_SECRET_KEY`.

### 4. Configure Netlify

In **Site configuration → Environment variables**, add `SUPABASE_URL` and `SUPABASE_SECRET_KEY`, then trigger a new deployment. The application refuses to silently use filesystem storage on Netlify when these variables are missing.

### 5. Verify persistence

Submit a test report through `/reports`, then check the `kinetic_cases` table in Supabase. Open the resulting case from `/cases`, update its verification checklist, and confirm the same row's JSON record reflects the update. Demo seed records are inserted once when the connected table is empty and remain labelled as demo data.

### Storage design and access warning

This first migration stores the full case object in a JSONB column to avoid losing nested evidence fields while the MVP's model is still evolving. It also stores indexed metadata (case ID, status, coordinates, observation time, creation time, and demo flag). A future migration can split high-volume observations and uploaded images into dedicated relational tables and Supabase Storage.

The current MVP does not yet implement user sign-in or role-based access for its application API routes. RLS blocks direct table access from the public client, but server API routes still expose the application's existing read and workflow actions. Treat this as a controlled prototype: do not collect sensitive personal information or real identifiable complainant data until API authentication, authorization, and privacy controls are implemented.
