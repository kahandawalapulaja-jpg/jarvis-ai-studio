import { Suspense, lazy, useEffect, useState } from "react";
import { AuthGate } from "./components/AuthGate.tsx";
import { OfflineIndicator } from "./components/OfflineIndicator.tsx";
import { SiteLayout } from "./components/SiteLayout.tsx";
import { AuthProvider } from "./context/AuthContext.tsx";
import type { AppRoute, UiLang, UserProfile } from "./types.ts";
import { loadProfile, saveProfile } from "./utils/storage.ts";

const WorkspacePage = lazy(() =>
  import("./pages/WorkspacePage.tsx").then((m) => ({ default: m.WorkspacePage }))
);
const LandingPage = lazy(() =>
  import("./pages/LandingPage.tsx").then((m) => ({ default: m.LandingPage }))
);
const GamesPage = lazy(() =>
  import("./pages/GamesPage.tsx").then((m) => ({ default: m.GamesPage }))
);
const ImageStudioPage = lazy(() =>
  import("./pages/ImageStudioPage.tsx").then((m) => ({ default: m.ImageStudioPage }))
);
const UpdatesPage = lazy(() =>
  import("./pages/UpdatesPage.tsx").then((m) => ({ default: m.UpdatesPage }))
);
const SettingsPage = lazy(() =>
  import("./pages/SettingsPage.tsx").then((m) => ({ default: m.SettingsPage }))
);
const FeaturesPage = lazy(() =>
  import("./pages/InfoPages.tsx").then((m) => ({ default: m.FeaturesPage }))
);
const AboutPage = lazy(() =>
  import("./pages/InfoPages.tsx").then((m) => ({ default: m.AboutPage }))
);
const DownloadPage = lazy(() =>
  import("./pages/InfoPages.tsx").then((m) => ({ default: m.DownloadPage }))
);
const PrivacyPage = lazy(() =>
  import("./pages/InfoPages.tsx").then((m) => ({ default: m.PrivacyPage }))
);
const TermsPage = lazy(() =>
  import("./pages/InfoPages.tsx").then((m) => ({ default: m.TermsPage }))
);
const ContactPage = lazy(() =>
  import("./pages/InfoPages.tsx").then((m) => ({ default: m.ContactPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-[#070b14] dark:text-slate-400">
      <span>Loading JARVIS AI…</span>
    </div>
  );
}

const ROUTE_PATHS: Record<AppRoute, string> = {
  home: "/home",
  app: "/",
  images: "/images",
  games: "/games",
  updates: "/updates",
  features: "/features",
  about: "/about",
  download: "/download",
  settings: "/settings",
  privacy: "/privacy",
  terms: "/terms",
  contact: "/contact",
};

const ROUTE_TITLES: Record<AppRoute, string> = {
  home: "Overview – JARVIS AI | Sri Lanka",
  app: "JARVIS AI – Sinhala & English AI Assistant | Sri Lanka",
  images: "Image Studio – JARVIS AI",
  games: "JARVIS Games – Play Original Arcade Games",
  updates: "Daily Evolution & Updates – JARVIS AI",
  features: "Features – JARVIS AI",
  about: "About – JARVIS AI",
  download: "Install JARVIS AI – Android, Windows & iPhone",
  settings: "Settings – JARVIS AI",
  privacy: "Privacy Policy – JARVIS AI",
  terms: "Terms of Service – JARVIS AI",
  contact: "Contact – JARVIS AI",
};

function getCurrentRoute(): AppRoute {
  const p = window.location.pathname.replace(/\/+$/, "") || "/";
  if (p === "/" || p.startsWith("/app")) return "app";
  if (p === "/home") return "home";
  if (p === "/images") return "images";
  if (p === "/games") return "games";
  if (p === "/updates") return "updates";
  if (p === "/features") return "features";
  if (p === "/about") return "about";
  if (p === "/download") return "download";
  if (p === "/settings") return "settings";
  if (p === "/privacy") return "privacy";
  if (p === "/terms") return "terms";
  if (p === "/contact") return "contact";
  return "app";
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => getCurrentRoute());
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());

  useEffect(() => {
    const root = document.documentElement;
    if (profile.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        "content",
        profile.theme === "dark" ? "#070b14" : "#f7f9fc"
      );
    }
  }, [profile.theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (profile.reducedMotion) {
      root.classList.add("reduced-motion");
    } else {
      root.classList.remove("reduced-motion");
    }
  }, [profile.reducedMotion]);

  useEffect(() => {
    document.title = ROUTE_TITLES[route];
  }, [route]);

  useEffect(() => {
    const onPopState = () => setRoute(getCurrentRoute());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = (target: AppRoute) => {
    const nextPath = ROUTE_PATHS[target];
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
    setRoute(target);
    window.scrollTo({ top: 0 });
  };

  const handleUpdateProfile = (next: UserProfile) => {
    setProfile(next);
    saveProfile(next);
  };

  const handleChangeLang = (lang: UiLang) => {
    handleUpdateProfile({ ...profile, uiLang: lang });
  };

  const handleToggleTheme = () => {
    handleUpdateProfile({
      ...profile,
      theme: profile.theme === "dark" ? "light" : "dark",
    });
  };

  if (route === "app") {
    return (
      <AuthProvider>
        <AuthGate
          profile={profile}
          onUpdateProfile={handleUpdateProfile}
          onChangeLang={handleChangeLang}
          onToggleTheme={handleToggleTheme}
          onNavigate={navigate}
        >
          <Suspense fallback={<RouteFallback />}>
            <WorkspacePage
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              onNavigate={navigate}
            />
          </Suspense>
        </AuthGate>
        <OfflineIndicator uiLang={profile.uiLang} />
      </AuthProvider>
    );
  }

  return (
    <AuthProvider>
      <SiteLayout
        activeRoute={route}
        uiLang={profile.uiLang}
        theme={profile.theme}
        onNavigate={navigate}
        onChangeLang={handleChangeLang}
        onToggleTheme={handleToggleTheme}
      >
        <Suspense fallback={<RouteFallback />}>
          {route === "home" && (
            <LandingPage uiLang={profile.uiLang} onNavigate={navigate} />
          )}
          {route === "images" && <ImageStudioPage uiLang={profile.uiLang} />}
          {route === "games" && (
            <GamesPage
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              onNavigate={navigate}
            />
          )}
          {route === "updates" && (
            <UpdatesPage uiLang={profile.uiLang} onNavigate={navigate} />
          )}
          {route === "features" && (
            <FeaturesPage uiLang={profile.uiLang} onNavigate={navigate} />
          )}
          {route === "about" && <AboutPage uiLang={profile.uiLang} />}
          {route === "download" && <DownloadPage uiLang={profile.uiLang} />}
          {route === "settings" && (
            <SettingsPage
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              onNavigate={navigate}
            />
          )}
          {route === "privacy" && <PrivacyPage uiLang={profile.uiLang} />}
          {route === "terms" && <TermsPage uiLang={profile.uiLang} />}
          {route === "contact" && <ContactPage uiLang={profile.uiLang} />}
        </Suspense>
      </SiteLayout>
      <OfflineIndicator uiLang={profile.uiLang} />
    </AuthProvider>
  );
}

export default App;
