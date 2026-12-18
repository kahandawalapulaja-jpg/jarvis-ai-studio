# JARVIS AI

**Created by Pulaja Kahandawala · Sri Lanka 🇱🇰**

JARVIS AI is an independent Sinhala-first AI assistant project with English support. The web app includes general chat, coding, study, writing and idea modes, browser chat history, and optional Google Search grounding.

## Files

- `main.py` — FastAPI website and AI chat backend.
- `requirements.txt` — Python dependencies.
- `render.yaml` — Render deployment Blueprint.

## Deploy to Render

1. Open Render and connect this private GitHub repository.
2. Choose **New → Blueprint** and select this repository.
3. Before deploying, add the secret values requested by Render:
   - `GEMINI_API_KEY` — create in Google AI Studio. Keep it secret.
   - `SITE_ACCESS_PASSWORD` — choose a long, unique private beta password.
   - `PUBLIC_SITE_URL` — add the Render URL after the first deployment, then redeploy.
4. Deploy. The public home page is available at `/`; the AI chat is at `/app`.
5. Test `/healthz`, then add the public URL to Google Search Console and submit `/sitemap.xml`.

The AI application and API are protected by HTTP Basic authentication in production. The username is `jarvis`; use the password set in Render. Do not share it publicly.

## Privacy and safety

Never commit API keys, passwords, `.env`, or virtual-environment folders. The public server does not control a visitor's private laptop. Do not enable remote computer control on public hosting.

The project uses third-party AI services where configured. It does not claim ownership of Google's or other providers' models. AI answers can be wrong; verify important information.

**Project creator: Pulaja Kahandawala.**