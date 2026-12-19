# JARVIS AI

**Created by Pulaja Kahandawala · Sri Lanka**

JARVIS AI is an independent Sinhala-first AI assistant web app with English and Singlish support.

## Features
- Public bilingual landing page (`/`) and full AI workspace (`/app`).
- General chat, Coding Tutor, Study, Writing, and Ideas modes.
- Multi-conversation browser history with search, rename/delete, and Markdown export.
- Optional Google Search grounding with clickable source links.
- AI image creation with selectable aspect ratios (`1:1`, `16:9`, `4:3`, `9:16`) and downloads.
- Safe Markdown rendering with syntax-styled code blocks and one-click copy.
- Personal name and optional memory stored locally in the visitor's browser.
- SEO metadata, OpenGraph/Twitter cards, JSON-LD schema, `robots.txt`, `sitemap.xml`, and Web App Manifest.

## Deploy Free on Render (Node.js 22)
1. Push this repository to GitHub.
2. On [render.com](https://render.com), click **New → Blueprint** and select your GitHub repository (it uses `render.yaml` automatically with `plan: free`).
3. Add your `GEMINI_API_KEY` environment variable in Render.
4. Deploy! After your first deploy gives you a live URL (e.g. `https://your-app.onrender.com`), add it as `PUBLIC_SITE_URL`.

## Submit to Google Search Console
1. Open [Google Search Console](https://search.google.com/search-console) and choose **Add Property → URL prefix** with your live Render URL (or custom domain).
2. Under **HTML tag**, copy only the `content="..."` value.
3. Add `GOOGLE_SITE_VERIFICATION=<that value>` in Render Environment Variables and redeploy.
4. Click **Verify** in Google Search Console.
5. Submit your sitemap URL: `https://your-domain/sitemap.xml`.

## Rate Limits & Safety
- No user accounts or passwords are required.
- Per-IP fair-use limits: chat `8/min` & `100/day`; image generation `5/day`.
- Visitor names, memory, and conversations stay in browser local storage only.
- Never enter passwords, API keys, or sensitive personal records into chat.

**Project creator: Pulaja Kahandawala · Sri Lanka.**