# Kinetic Trace · Catalyst 2026

Hackathon MVP by Kinetic Minds for community environmental observations in the Sunsari–Morang corridor, Nepal.

## Run locally

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. Use a phone-width viewport (360 px or wider) to test live camera capture and the bottom navigation. Demo cases are available without API credentials.

## Assumptions and limitations

- The reported claim about 500+ industries and the Rising Nepal publication date have not been independently verified, so neither is stated as a fact in the product. The ledger contains only the three supplied, attributed claims and prominently asks users to verify the date/source.
- Industry locations and names are placeholders in `data/industries.demo.json`; they are not actual businesses or measured sources. The candidate-zone values are relative scores among these demo points, never a probability of guilt.
- Municipal centroids in `data/authorities.json` are approximate demo coordinates. Authority assignments are routing suggestions, not legal determinations.
- All seeded reports are synthetic and labelled DEMO. Forecast/reanalysis data are regional context only, not local measurements. If any weather provider is unavailable, its reading is replaced by a labelled SIMULATED fixture.
- User submissions and compressed photos are written to `data/cases.json`. This is a local hackathon store, not a production database; serverless/ephemeral deployments may lose data and the JSON file is not a multi-user database.
- Notices are drafts. Explicit human approval is required; approval only marks the draft approved and never sends it to an authority.
- Photos are optional, resized client-side to a maximum 1280 px JPEG at approximately 0.8 quality, and capped server-side. Do not upload sensitive images.
- “Open camera” requests a live device camera (rear-facing preferred on phones; the available webcam on laptops), and lets users switch cameras when the browser exposes multiple devices. Camera permission is required, and live access needs HTTPS or localhost; “Choose photo” remains available as a fallback.
- Location is requested only after the user selects “Use my location”; manual coordinates and map selection are also available. The analysis is limited to the Biratnagar corridor coordinate bounds.
- If `ZAI_API_KEY` is absent, `USE_FIXTURES=true`, or a provider fails, the workflow uses visibly labelled simulated extraction, summary, or notice content so the demo remains usable.

## Environment

Create `.env.local` from `.env.example`. All keys are server-only:

```dotenv
ZAI_API_KEY=
ZAI_BASE_URL=https://api.z.ai/api/paas/v4
ZAI_VISION_MODEL=glm-5.3-flash
ZAI_TEXT_MODEL=glm-5.4
USE_FIXTURES=false
```

Z.ai's current chat-completions reference uses `https://api.z.ai/api/paas/v4/chat/completions`; its vision guide demonstrates multimodal `image_url` messages and the `glm-5.3-flash` model. Model access can vary by account; change the model names in the server environment if needed. No `NEXT_PUBLIC_` API credentials are used.

## Weather provenance

- Open-Meteo forecast API: hourly 10 m wind speed/direction, temperature, humidity; matched to the report time. Wind direction is used for the deterministic upwind calculation.
- NASA POWER Daily Point API: 10 m wind speed/direction and precipitation for context/cross-check. Its coarse grid and publication lag mean it is not a local measurement. NASA fill values are rejected.
- If the wind directions differ by more than 60°, or either input is simulated, case confidence is downgraded.
- All external requests have timeouts and labelled fixture fallbacks. Set `USE_FIXTURES=true` to run fully offline.

## Human review

The route from observation to notice is: report → vision/text extraction → weather and deterministic geography → approximate authority suggestion → verification checklist → notice draft → explicit named human approval. A candidate-zone map match is not evidence that any facility is responsible. No external notice submission is implemented.

## Validation and deployment

```bash
npm run test
npm run build
```

The Netlify Next.js plugin configuration is in `netlify.toml`. Configure the server-only variables in the deployment dashboard. Use durable storage before any public/production deployment. OpenStreetMap tiles require visible attribution and compliance with the tile usage policy.

## Source references checked for this MVP

- [Z.ai Chat Completion API](https://docs.z.ai/api-reference/llm/chat-completion)
- [Z.ai Vision Understanding](https://docs.z.ai/guides/capabilities/vision)
- [Open-Meteo Forecast API](https://open-meteo.com/en/docs)
- [NASA POWER Daily API](https://power.larc.nasa.gov/docs/services/api/temporal/daily/)
