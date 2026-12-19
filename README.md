# Kinetic Trace

Kinetic Trace is a Next.js environmental intelligence and accountability MVP for the Sunsari-Morang corridor.

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Environment

Copy `.env.example` to `.env.local` and set `ZAI_API_KEY`. `ZAI_BASE_URL` and `ZAI_MODEL` are optional. API keys remain server-side and are only used by `/api/analyze`.

## Data and privacy

The MVP initially stores community submissions in browser local storage. Seeded records are explicitly marked DEMO. Reporter contact details are excluded from public report views and stored only with the local browser record. This is demonstration storage, not production persistent storage.

## Netlify

The project includes `netlify.toml` and uses the Netlify Next.js plugin. Configure the server-side Z.ai environment variables in the Netlify dashboard. Never commit `.env.local` or secrets.

The interactive map uses OpenStreetMap tiles. Follow OpenStreetMap attribution requirements and tile usage policies.
