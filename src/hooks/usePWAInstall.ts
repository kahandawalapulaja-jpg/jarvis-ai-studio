import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type InstallPlatform = "android" | "ios" | "windows" | "macos" | "other";
export type InstallBrowser = "chrome" | "edge" | "safari" | "firefox" | "other";

export interface PWAInstallState {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isWindows: boolean;
  isStandalone: boolean;
  platform: InstallPlatform;
  browser: InstallBrowser;
  outcome: "idle" | "accepted" | "dismissed";
  install: () => Promise<"accepted" | "dismissed" | "unavailable">;
}

// Keep captured prompt shared across mounted components so header/sidebar/download stay in sync
let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let sharedInstalled = false;
let listenersBound = false;
const subscribers = new Set<() => void>();

function notify() {
  for (const fn of subscribers) fn();
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: window-controls-overlay)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function detectPlatform(): InstallPlatform {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua) || (ua.includes("macintosh") && navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  if (/android/.test(ua)) return "android";
  if (/windows|win32|win64/.test(ua)) return "windows";
  if (/macintosh|mac os x/.test(ua)) return "macos";
  return "other";
}

function detectBrowser(): InstallBrowser {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent.toLowerCase();
  if (/edg\//.test(ua)) return "edge";
  if (/firefox\//.test(ua)) return "firefox";
  if (/chrome\//.test(ua) || /crios\//.test(ua)) return "chrome";
  if (/safari\//.test(ua)) return "safari";
  return "other";
}

function bindGlobalListeners() {
  if (listenersBound || typeof window === "undefined") return;
  listenersBound = true;
  sharedInstalled = detectStandalone();

  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault();
    sharedDeferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener("appinstalled", () => {
    sharedInstalled = true;
    sharedDeferredPrompt = null;
    notify();
  });

  const mq = window.matchMedia?.("(display-mode: standalone)");
  mq?.addEventListener?.("change", (ev) => {
    if (ev.matches) {
      sharedInstalled = true;
      sharedDeferredPrompt = null;
      notify();
    }
  });
}

export function usePWAInstall(): PWAInstallState {
  const [, forceUpdate] = useState(0);
  const [outcome, setOutcome] = useState<"idle" | "accepted" | "dismissed">("idle");

  useEffect(() => {
    bindGlobalListeners();
    const cb = () => forceUpdate((n) => n + 1);
    subscribers.add(cb);
    if (detectStandalone() && !sharedInstalled) {
      sharedInstalled = true;
      cb();
    }
    return () => {
      subscribers.delete(cb);
    };
  }, []);

  const platform = detectPlatform();
  const browser = detectBrowser();
  const isInstalled = sharedInstalled || detectStandalone();

  const install = useCallback(async (): Promise<"accepted" | "dismissed" | "unavailable"> => {
    const promptEvent = sharedDeferredPrompt;
    if (!promptEvent) return "unavailable";
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      setOutcome(choice.outcome);
      if (choice.outcome === "accepted") {
        sharedInstalled = true;
        sharedDeferredPrompt = null;
      } else {
        // Clear consumed event; browser may fire a fresh one later
        sharedDeferredPrompt = null;
      }
      notify();
      return choice.outcome;
    } catch {
      return "unavailable";
    }
  }, []);

  return {
    isInstallable: Boolean(sharedDeferredPrompt) && !isInstalled,
    isInstalled,
    isIOS: platform === "ios",
    isAndroid: platform === "android",
    isWindows: platform === "windows",
    isStandalone: isInstalled,
    platform,
    browser,
    outcome,
    install,
  };
}
