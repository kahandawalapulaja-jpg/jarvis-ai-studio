# JARVIS AI

**Created by Pulaja Kahandawala · Sri Lanka 🇱🇰**

JARVIS AI is an independent Sinhala-first AI assistant website with English and Singlish support.

## Features
- General AI chat, coding, study, writing and idea modes.
- Optional Google Search grounding for current information.
- AI image generation using a separate Gemini image model.
- Personal greeting by the visitor's chosen name.
- Conversation history and optional memory stored in that visitor's browser.
- Responsive design for phones and computers.
- Public landing page and public chat interface.

## Deploy on Render
1. Create a Render Blueprint from this GitHub repository.
2. Add GEMINI_API_KEY as a secret environment variable in Render. Create the key in Google AI Studio and keep it private.
3. Deploy the service. The app uses gemini-3.8-flash for chat and gemini-3.1-flash-image for image generation.
4. Add the final Render URL to PUBLIC_SITE_URL after the first deploy if desired.

No access password is required for visitors. Public use is rate-limited by IP (chat: 8 requests/minute and 100/day; image generation: 5/day per IP). These are basic safeguards, not a guarantee against abuse. A public AI website can incur API charges; set budget alerts and quotas in the provider account before sharing widely. Image generation and Google Search grounding may have separate usage costs and availability limits.

## Privacy and safety
- Visitor names, chat history and optional memory are stored in that visitor's own browser local storage. They are not synced across devices or shared as an account.
- Do not enter passwords, private keys, personal secrets or sensitive information into the chat.
- The website cannot control a visitor's laptop or access their files.
- AI answers and generated images may be inaccurate or unsuitable. Verify important information and supervise use by children.
- Never commit API keys, passwords, .env, or virtual-environment folders.

**Project creator: Pulaja Kahandawala.**