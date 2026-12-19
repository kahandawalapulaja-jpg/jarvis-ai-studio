import { useEffect, useState } from "react";
import { LandingPage } from "./pages/LandingPage.tsx";
import { WorkspacePage } from "./pages/WorkspacePage.tsx";
import type { UiLang, UserProfile } from "./types.ts";
import { loadProfile, saveProfile } from "./utils/storage.ts";

function getCurrentRoute(): "home" | "app" {
  return window.location.pathname.startsWith("/app") ? "app" : "home";
}

export function App() {
  const [route, setRoute] = useState<"home" | "app">(() => getCurrentRoute());
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());

  useEffect(() => {
    const onPopState = () => setRoute(getCurrentRoute());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = (target: "home" | "app") => {
    const nextPath = target === "app" ? "/app" : "/";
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

  if (route === "app") {
    return (
      <WorkspacePage
        profile={profile}
        onUpdateProfile={handleUpdateProfile}
        onGoHome={() => navigate("home")}
      />
    );
  }

  return (
    <LandingPage
      uiLang={profile.uiLang}
      onChangeLang={handleChangeLang}
      onOpenApp={() => navigate("app")}
    />
  );
}
export default App;
