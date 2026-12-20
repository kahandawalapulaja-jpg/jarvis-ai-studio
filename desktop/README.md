# JARVIS AI — Windows Desktop App Package

Standalone Windows desktop launcher and Electron installer source for **JARVIS AI** (created by **Pulaja Kahandawala**, Sri Lanka).

## Option 1: Launch Immediately (No Node.js Required)
Double-click **`Start-JARVIS-AI.bat`** to open JARVIS AI in its own dedicated desktop app window via Microsoft Edge or Google Chrome (no browser tabs).

## Option 2: Build the Native Windows Installer (`.exe`)
1. Install [Node.js 22 LTS](https://nodejs.org/).
2. Double-click **`Build-Windows-Installer.bat`** (or run `npm install && npm run build:win:x64` in this folder).
3. Your installable `.exe` with Desktop shortcut, Start Menu shortcut, and Windows uninstaller will be created inside `dist/`.

## Option 3: Build via GitHub Actions (No Windows PC Required)
This repository includes `.github/workflows/build-windows-desktop.yml`.
Push to GitHub → **Actions** → **Build Windows Desktop Installer** → **Run workflow** → download the `.exe` artifact.

## Security
- Electron runs with `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, trusted-origin navigation checks, and HTTPS-only external links.
- **Zero API keys** are bundled inside this package.
