# JARVIS AI — Windows Desktop App (Electron)

Standalone Windows desktop wrapper for **JARVIS AI** (created by **Pulaja Kahandawala**, Sri Lanka).

## Features
- Opens directly into the JARVIS AI workspace without manually opening a browser.
- Startup splash screen (`splash.html`) and bilingual offline fallback (`offline.html`).
- Single-instance window lock with Desktop and Start Menu shortcuts plus full Windows uninstall support via NSIS.
- Hardened security defaults: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, trusted-origin navigation guard, and HTTPS-only external link handling.
- **Zero bundled API keys** — all AI requests flow securely through the hosted JARVIS AI HTTPS backend.

## Build the Windows Installer (`.exe`)

Because the AI Studio sandbox runs Linux without Windows packaging tools, no prebuilt `.exe` is committed here. Build the real installer in one of two ways:

### Option 1: Build on Windows 10/11
Requires [Node.js 20+](https://nodejs.org/).

```bash
cd desktop
npm install
npm run build:win
```

Output installers are written to `desktop/dist/`:
- `JARVIS AI-Setup-2.2.0-x64.exe`
- `JARVIS AI-Setup-2.2.0-arm64.exe`

To build only x64:
```bash
npm run build:win:x64
```

### Option 2: Build via GitHub Actions (No Windows PC Required)
This repository includes `.github/workflows/build-windows-desktop.yml`.

1. Push the repository to GitHub.
2. Open the **Actions** tab → **Build Windows Desktop Installer**.
3. Click **Run workflow** (or push a tag like `v2.2.0`).
4. Download the `.exe` installer from the workflow **Artifacts** section.

## Custom Backend URL (Optional)
By default the desktop app connects to `https://jarvis-ai-studio-ruby.vercel.app/app`. To test against a local dev server or custom domain, set `JARVIS_APP_URL` before launching:

```powershell
$env:JARVIS_APP_URL = "https://your-custom-domain.com/app"
npm start
```

Only `https://` URLs (or `http://localhost` / `http://127.0.0.1` for local development) are accepted.

## Custom `.ico` Icon (Optional)
`electron-builder` automatically converts `assets/icon.png` (512×512) into a Windows `.ico` during packaging. If you want to customize multi-resolution icons manually, replace `assets/icon.png` or add `assets/icon.ico` and point `build.win.icon` in `package.json` to it.
