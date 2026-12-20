import { useEffect, useState } from "react";
import { SiteLayout } from "./components/SiteLayout.tsx";
import { ImageStudioPage } from "./pages/ImageStudioPage.tsx";
import {
  AboutPage,
  ContactPage,
  DownloadPage,
  FeaturesPage,
  PrivacyPage,
  TermsPage,
} from "./pages/InfoPages.tsx";
import { LandingPage } from "./pages/LandingPage.tsx";
import { SettingsPage } from "./pages/SettingsPage.tsx";
import { WorkspacePage } from "./pages/WorkspacePage.tsx";
import type { AppRoute, UiLang, UserProfile } from "./types.ts";
import { loadProfile, saveProfile } from "./utils/storage.ts";

const ROUTE_PATHS: Record<AppRoute, string> = {
  home: "/home",
  app: "/",
  images: "/images",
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
  app: "JARVIS AI – Sinhala-First AI Assistant | Sri Lanka",
  images: "Image Generator – JARVIS AI",
  features: "Features – JARVIS AI",
  about: "About – JARVIS AI",
  download: "Download for Windows – JARVIS AI",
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
        profile.theme === "dark" ? "#070b14" : "#f8fafc"
      );
    }
  }, [profile.theme]);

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
      <WorkspacePage
        profile={profile}
        onUpdateProfile={handleUpdateProfile}
        onNavigate={navigate}
      />
    );
  }

  return (
    <SiteLayout
      activeRoute={route}
      uiLang={profile.uiLang}
      theme={profile.theme}
      onNavigate={navigate}
      onChangeLang={handleChangeLang}
      onToggleTheme={handleToggleTheme}
    >
      {route === "home" && (
        <LandingPage uiLang={profile.uiLang} onNavigate={navigate} />
      )}
      {route === "images" && <ImageStudioPage uiLang={profile.uiLang} />}
      {route === "features" && (
        <FeaturesPage uiLang={profile.uiLang} onNavigate={navigate} />
      )}
      {route === "about" && <AboutPage uiLang={profile.uiLang} />}
      {route === "download" && <DownloadPage uiLang={profile.uiLang} />}
      {route === "settings" && (
        <SettingsPage
          profile={profile}
          onUpdateProfile={handleUpdateProfile}
        />
      )}
      {route === "privacy" && <PrivacyPage uiLang={profile.uiLang} />}
      {route === "terms" && <TermsPage uiLang={profile.uiLang} />}
      {route === "contact" && <ContactPage uiLang={profile.uiLang} />}
    </SiteLayout>
  );
}

export default App;
