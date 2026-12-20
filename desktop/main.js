"use strict";

const { app, BrowserWindow, Menu, shell, ipcMain } = require("electron");
const path = require("node:path");

const DEFAULT_APP_URL = "https://jarvis-ai-studio-ruby.vercel.app/app";

function resolveAppUrl() {
  const candidate = (process.env.JARVIS_APP_URL || DEFAULT_APP_URL).trim();
  try {
    const parsed = new URL(candidate);
    if (
      parsed.protocol === "https:" ||
      (parsed.protocol === "http:" &&
        (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1"))
    ) {
      return parsed.toString();
    }
  } catch {
    // Fall back to the default HTTPS production URL
  }
  return DEFAULT_APP_URL;
}

const APP_URL = resolveAppUrl();
const ALLOWED_ORIGIN = new URL(APP_URL).origin;

let mainWindow = null;
let splashWindow = null;
let retryTimer = null;

function isSafeExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 440,
    height: 300,
    frame: false,
    transparent: false,
    resizable: false,
    center: true,
    show: true,
    backgroundColor: "#070b14",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  splashWindow.loadFile(path.join(__dirname, "splash.html"));
  splashWindow.on("closed", () => {
    splashWindow = null;
  });
}

function closeSplash() {
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.close();
  }
  splashWindow = null;
}

function loadMainApp() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.loadURL(APP_URL).catch(() => {
    showOfflineScreen();
  });
}

function showOfflineScreen() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  closeSplash();
  mainWindow.show();
  mainWindow.loadFile(path.join(__dirname, "offline.html")).catch(() => {});
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 620,
    show: false,
    title: "JARVIS AI",
    backgroundColor: "#070b14",
    icon: path.join(__dirname, "assets", "icon.png"),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });

  Menu.setApplicationMenu(null);

  // Open external links in the user's default browser (HTTPS/HTTP only)
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: "deny" };
  });

  // Restrict in-app navigation to the trusted JARVIS AI origin or local offline/splash screens
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith("file://")) return;
    try {
      const targetOrigin = new URL(url).origin;
      if (targetOrigin !== ALLOWED_ORIGIN) {
        event.preventDefault();
        if (isSafeExternalUrl(url)) {
          shell.openExternal(url).catch(() => {});
        }
      }
    } catch {
      event.preventDefault();
    }
  });

  mainWindow.webContents.on("did-finish-load", () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const currentUrl = mainWindow.webContents.getURL();
    if (!currentUrl.endsWith("offline.html")) {
      clearTimeout(retryTimer);
      closeSplash();
      mainWindow.show();
    }
  });

  mainWindow.webContents.on(
    "did-fail-load",
    (_event, errorCode, _errorDescription, _validatedURL, isMainFrame) => {
      if (!isMainFrame || errorCode === -3) return; // -3 is ERR_ABORTED
      showOfflineScreen();
    }
  );

  mainWindow.on("closed", () => {
    clearTimeout(retryTimer);
    mainWindow = null;
  });

  loadMainApp();
}

ipcMain.on("jarvis:retry", () => {
  loadMainApp();
});

// Ensure only one desktop instance runs at a time
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createSplashWindow();
    createMainWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
}
