# JARVIS AI

**Created by Pulaja Kahandawala · Sri Lanka**

JARVIS AI is an independent AI assistant project with Sinhala-first and English support. It includes chat, coding, study, writing, idea, and planning modes.

## Source package

The complete tested application source is stored in `JARVIS_AI_STUDIO_v1.4.zip`. The Render Blueprint at the repository root extracts this package during deployment.

## Deploy

1. Connect this private GitHub repository to Render.
2. Create a Blueprint deployment from the repository.
3. Add the required secret environment variables in Render:
   - `GEMINI_API_KEY`
   - `SITE_ACCESS_PASSWORD` (use a long, unique password)
   - `PUBLIC_SITE_URL` (set after Render assigns the public URL)
   - `GOOGLE_SITE_VERIFICATION` (optional; set after Search Console verification)
4. Deploy and test the landing page, private AI application, and health endpoint.
5. Submit `https://YOUR-DOMAIN/sitemap.xml` in Google Search Console.

Never commit API keys, passwords, `.env`, or virtual-environment folders.

## Important

The public deployment keeps the AI application behind a private beta password until individual user accounts, usage limits, and billing controls are added. Local Windows PC control is disabled in production.

This project does not claim ownership of third-party AI models or services.