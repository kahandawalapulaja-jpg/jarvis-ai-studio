import { useEffect, useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import siteBackdropDark from "../assets/images/site_backdrop_dark_v3_1798294134897.jpg";
import siteBackdropLight from "../assets/images/site_backdrop_light_1798290941927.jpg";
import type { AppRoute, ThemeMode, UiLang } from "../types.ts";
import {
  loadCustomBackdrop,
  subscribeBackdropChange,
  type CustomBackdropRecord,
} from "../utils/backdropPreference.ts";
import { BrandLogo } from "./BrandLogo.tsx";
import { PWAInstallButton } from "./PWAInstallButton.tsx";

interface SiteLayoutProps {
  activeRoute: AppRoute;
  uiLang: UiLang;
  theme: ThemeMode;
  onNavigate: (route: AppRoute) => void;
  onChangeLang: (lang: UiLang) => void;
  onToggleTheme: () => void;
  children: React.ReactNode;
}

export function SiteLayout({
  activeRoute,
  uiLang,
  theme,
  onNavigate,
  onChangeLang,
  onToggleTheme,
  children,
}: SiteLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [customBackdrop, setCustomBackdrop] = useState<CustomBackdropRecord | null>(() =>
    loadCustomBackdrop()
  );
  const isSi = uiLang === "si";

  useEffect(() => {
    return subscribeBackdropChange((record) => {
      setCustomBackdrop(record);
    });
  }, []);

  const navLinks: Array<{ route: AppRoute; label: string }> = [
    { route: "games", label: "Games" },
    { route: "features", label: isSi ? "විශේෂාංග" : "Features" },
    { route: "images", label: isSi ? "රූප සෑදීම" : "Images" },
    { route: "download", label: isSi ? "Install App" : "Install" },
  ];

  const handleLink = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <div className="relative isolate flex min-h-screen flex-col text-slate-900 dark:text-slate-100">
      {/* Full-bleed site background layer with measured WCAG contrast scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-slate-50 dark:bg-[#070b14]"
      >
        {customBackdrop ? (
          <img
            src={customBackdrop.dataUrl}
            alt=""
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-85 transition-opacity duration-500"
          />
        ) : (
          <>
            <img
              src={siteBackdropLight}
              alt=""
              decoding="async"
              referrerPolicy="no-referrer"
              className="block h-full w-full object-cover opacity-90 dark:hidden"
            />
            <img
              src={siteBackdropDark}
              alt=""
              decoding="async"
              referrerPolicy="no-referrer"
              className="hidden h-full w-full object-cover opacity-95 dark:block"
            />
          </>
        )}
        <div
          className={`absolute inset-0 ${
            customBackdrop
              ? "bg-white/62 dark:bg-[#060911]/66"
              : "bg-white/52 dark:bg-[#060911]/55"
          }`}
        />
      </div>

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200/75 bg-white/78 backdrop-blur-md dark:border-slate-800/75 dark:bg-[#070b14]/78">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => handleLink("home")}
            className="font-display inline-flex shrink-0 items-center whitespace-nowrap text-lg font-bold tracking-tight text-slate-950 transition-colors hover:text-sky-600 dark:text-white dark:hover:text-sky-400"
          >
            <span>JARVIS AI</span>
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex dark:text-slate-400"
          >
            {navLinks.map((item) => {
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleLink(item.route)}
                  className={`shrink-0 whitespace-nowrap border-b-2 py-1 transition-colors ${
                    active
                      ? "border-sky-600 text-slate-950 dark:border-sky-400 dark:text-white"
                      : "border-transparent hover:border-slate-300 hover:text-slate-950 dark:hover:border-slate-600 dark:hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA (plus mobile menu trigger on small screens) */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => handleLink("app")}
              className="shrink-0 whitespace-nowrap rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
            >
              {isSi ? "Chat අරඹන්න" : "Open Chat"}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 md:hidden dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-slate-200 bg-white px-4 py-4 md:hidden dark:border-slate-800 dark:bg-[#0b101b]"
          >
            <div className="flex flex-col space-y-1">
              {[
                { route: "home" as AppRoute, label: isSi ? "මුල් පිටුව" : "Home" },
                ...navLinks,
                {
                  route: "updates" as AppRoute,
                  label: isSi ? "දෛනික Updates" : "Daily Updates",
                },
                {
                  route: "settings" as AppRoute,
                  label: isSi ? "සැකසුම්" : "Settings",
                },
                {
                  route: "contact" as AppRoute,
                  label: isSi ? "සම්බන්ධ වන්න" : "Contact",
                },
              ].map((item) => (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleLink(item.route)}
                  className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    activeRoute === item.route
                      ? "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <PWAInstallButton uiLang={uiLang} variant="sidebar" />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#070b14]">
                <button
                  type="button"
                  onClick={() => onChangeLang("si")}
                  className={`rounded-md px-3 py-1 text-xs font-medium ${
                    isSi
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  සිංහල
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang("en")}
                  className={`rounded-md px-3 py-1 text-xs font-medium ${
                    !isSi
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  English
                </button>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-800 dark:text-slate-300"
              >
                {theme === "dark" ? (
                  <>
                    <Sun className="h-3.5 w-3.5" />
                    <span>Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    <span>Dark</span>
                  </>
                )}
              </button>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Quiet, Complete Multi-Page Footer */}
      <footer className="border-t border-slate-200/80 bg-white/82 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#090d16]/82">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={() => handleLink("home")}
                className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-950 dark:text-white"
              >
                <BrandLogo size={26} />
                <span>JARVIS AI</span>
              </button>
              <p className="mt-3 max-w-sm sinhala-text text-sm text-slate-600 dark:text-slate-400">
                {isSi
                  ? "ශ්‍රී ලංකාවේ Pulaja Kahandawala විසින් නිර්මාණය කළ සිංහල සහ English AI සහායක වේදිකාව."
                  : "A modern Sinhala and English AI assistant platform created by Pulaja Kahandawala in Sri Lanka."}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0d1322]">
                  <button
                    type="button"
                    onClick={() => onChangeLang("si")}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      isSi
                        ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                        : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    සිංහල
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeLang("en")}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      !isSi
                        ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white"
                        : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    English
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0d1322] dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {theme === "dark" ? (
                    <>
                      <Sun className="h-3.5 w-3.5" />
                      <span>{isSi ? "Light" : "Light mode"}</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5" />
                      <span>{isSi ? "Dark" : "Dark mode"}</span>
                    </>
                  )}
                </button>
                <PWAInstallButton uiLang={uiLang} variant="compact" />
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                {isSi ? "වේදිකාව" : "Platform"}
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => handleLink("app")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "AI Chat Workspace" : "AI Chat"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleLink("games")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "JARVIS Games" : "JARVIS Games"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleLink("updates")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "දෛනික Updates" : "Daily Updates"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleLink("images")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "Image Generator" : "Image Generator"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleLink("features")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "විශේෂාංග" : "Features"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleLink("download")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "Windows App" : "Download for Windows"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleLink("settings")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "සැකසුම්" : "Settings"}
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                {isSi ? "තොරතුරු" : "Information"}
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => handleLink("about")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "JARVIS AI ගැන" : "About JARVIS AI"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleLink("contact")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "සම්බන්ධ වන්න" : "Contact"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleLink("privacy")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "පෞද්ගලිකත්ව ප්‍රතිපත්තිය" : "Privacy Policy"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleLink("terms")}
                    className="hover:text-slate-950 dark:hover:text-white"
                  >
                    {isSi ? "භාවිත නියමයන්" : "Terms of Service"}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-500">
            <span>
              © {new Date().getFullYear()} JARVIS AI · Created by Pulaja Kahandawala · Sri Lanka
            </span>
            <span>Sinhala · English</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
