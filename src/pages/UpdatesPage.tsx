import { useEffect, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Gamepad2,
  Globe,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.tsx";
import { publishEvolutionSummaryToFirestore } from "../lib/firebase.ts";
import type { AppRoute, UiLang } from "../types.ts";
import {
  fetchEvolutionHistory,
  markEvolutionDateSeen,
  safeExternalUrl,
  type EvolutionRecord,
} from "../utils/dailyEvolutionClient.ts";

interface UpdatesPageProps {
  uiLang: UiLang;
  onNavigate: (route: AppRoute) => void;
}

function formatColomboFromIso(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return `${new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Colombo",
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(d)} (Asia/Colombo)`;
  } catch {
    return iso;
  }
}

export function UpdatesPage({ uiLang, onNavigate }: UpdatesPageProps) {
  const isSi = uiLang === "si";
  const { user, isAdmin } = useAuth();
  const [entries, setEntries] = useState<EvolutionRecord[]>([]);
  const [nextRunIso, setNextRunIso] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [syncNotice, setSyncNotice] = useState("");
  const [syncing, setSyncing] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError("");
    const data = await fetchEvolutionHistory(30);
    if (!data || data.entries.length === 0) {
      setError(
        isSi
          ? "දෛනික යාවත්කාලීන ඉතිහාසය දැනට ලබාගත නොහැකි වුණා."
          : "Could not load daily evolution history right now."
      );
      setLoading(false);
      return;
    }
    setEntries(data.entries);
    setNextRunIso(data.nextScheduledRunUtc);
    markEvolutionDateSeen(data.entries[0].dateKey);
    setLoading(false);
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const latest = entries[0] ?? null;

  const handleAdminMirror = async () => {
    if (!user || !isAdmin || !latest) return;
    setSyncing(true);
    setSyncNotice("");
    try {
      await publishEvolutionSummaryToFirestore({
        uid: user.uid,
        dateKey: latest.dateKey,
        titleEn: latest.titleEn,
        titleSi: latest.titleSi,
        summaryEn: latest.summaryEn,
        summarySi: latest.summarySi,
        sourceMode: latest.sourceMode,
        highlights: latest.highlights,
      });
      setSyncNotice(
        isSi
          ? `Firestore වෙත ${latest.dateKey} සාරාංශය සුරැකුවා.`
          : `Mirrored ${latest.dateKey} summary to Cloud Firestore.`
      );
    } catch {
      setSyncNotice(
        isSi
          ? "Firestore වෙත සුරැකීමේදී දෝෂයක් ඇති වුණා."
          : "Could not mirror snapshot to Cloud Firestore."
      );
    } finally {
      setSyncing(false);
    }
  };

  const sourceLabel = (mode: EvolutionRecord["sourceMode"]) => {
    if (mode === "gemini-grounded") return isSi ? "Web Verified" : "Web Verified";
    if (mode === "gemini-generated") return isSi ? "AI Curated" : "AI Curated";
    return isSi ? "Daily Edition" : "Daily Edition";
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400">
            <CalendarClock className="h-3.5 w-3.5" />
            <span>
              {isSi
                ? "සෑම දිනකම 12:05 AM (ශ්‍රී ලංකා වේලාවෙන්) යාවත්කාලීන වේ"
                : "Updated Daily · 12:05 AM Sri Lanka Time"}
            </span>
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            {isSi ? "දෛනික Updates & Missions" : "Daily Updates & Missions"}
          </h1>
          <p className="mt-2 max-w-2xl sinhala-text text-sm text-slate-600 dark:text-slate-400">
            {isSi
              ? "සෑම දිනකම අලුත් game challenges, bonus XP rewards සහ තෝරාගත් තොරතුරු ස්වයංක්‍රීයව මෙහි පළ වේ."
              : "Discover fresh game challenges, bonus XP rewards, and curated knowledge refreshed automatically every day."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white/85 px-4 py-2 text-xs font-semibold text-slate-800 backdrop-blur-sm hover:bg-white dark:border-slate-700 dark:bg-[#0d1322]/85 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>{isSi ? "Refresh" : "Refresh"}</span>
        </button>
      </div>

      {/* Concise public transparency notice */}
      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white/82 p-4 text-xs text-slate-700 backdrop-blur-sm dark:border-slate-800/80 dark:bg-[#0c1324]/80 dark:text-slate-300">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
        <p className="sinhala-text leading-relaxed">
          {isSi
            ? "දෛනික තොරතුරු සත්‍ය මූලාශ්‍ර සබැඳි සමඟින් පළ වන අතර, සෑම දිනකම නව ක්‍රීඩා අභියෝග ස්වයංක්‍රීයව සූදානම් වේ."
            : "Daily digests feature verified source links alongside newly rotated game challenges and rewards every day."}
        </p>
      </div>

      {nextRunIso && (
        <div className="mt-4 text-xs text-slate-500 tabular-nums dark:text-slate-400">
          {isSi ? "ඊළඟ යාවත්කාලීනය:" : "Next update:"}{" "}
          <strong className="text-slate-800 dark:text-slate-200">
            {formatColomboFromIso(nextRunIso)}
          </strong>
        </div>
      )}

      {syncNotice && (
        <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-200">
          {syncNotice}
        </div>
      )}

      {error && (
        <div className="mt-8 rounded-2xl border border-rose-300 bg-rose-50 p-5 text-sm text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200">
          {error}
        </div>
      )}

      {loading && !latest && (
        <div className="mt-10 flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-500 dark:border-slate-800 dark:bg-[#0d1322]">
          <Sparkles className="h-4 w-4 text-sky-500" />
          <span>{isSi ? "දෛනික යාවත්කාලීන පූරණය වෙමින්..." : "Loading evolution records..."}</span>
        </div>
      )}

      {latest && (
        <div className="mt-8 space-y-8">
          {/* Latest Snapshot Hero */}
          <section className="rounded-3xl border border-slate-200/80 bg-white/88 p-6 backdrop-blur-md sm:p-8 dark:border-slate-800/80 dark:bg-[#0c1324]/84">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                  {latest.dateKey}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-sky-700 dark:text-sky-400">
                  {sourceLabel(latest.sourceMode)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{latest.colomboTimestamp}</span>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => void handleAdminMirror()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-500/20 disabled:opacity-60 dark:text-sky-200"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{syncing ? "Syncing..." : "Mirror to Firestore"}</span>
                </button>
              )}
            </div>

            <h2 className="mt-4 text-2xl font-bold text-slate-950 dark:text-white">
              {isSi ? latest.titleSi : latest.titleEn}
            </h2>
            <p className="mt-2 sinhala-text text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {isSi ? latest.summarySi : latest.summaryEn}
            </p>

            {latest.highlights.length > 0 && (
              <ul className="mt-5 grid gap-2 text-xs text-slate-700 sm:grid-cols-2 dark:text-slate-300">
                {latest.highlights.map((item, idx) => (
                  <li
                    key={`${latest.dateKey}-hl-${idx}`}
                    className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-[#070b14]"
                  >
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500 dark:text-cyan-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Daily Playable Game Drop */}
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-xl font-bold text-slate-950 dark:text-white">
                  <Gamepad2 className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
                  <span>{isSi ? "අද දවසේ Playable Game Drop" : "Today's Playable Game Drop"}</span>
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {isSi ? latest.gameDrop.missionSi : latest.gameDrop.missionEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("games")}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:from-sky-500 hover:to-indigo-500 dark:from-cyan-400 dark:via-sky-400 dark:to-blue-500 dark:text-slate-950"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{isSi ? "Play Daily Missions" : "Open Games Hub"}</span>
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl border border-cyan-500/30 bg-white p-5 dark:bg-[#0d1322]">
                <div className="flex items-center justify-between text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                  <span>Storm Blade 3D</span>
                  <span className="inline-flex items-center gap-1 tabular-nums text-amber-600 dark:text-amber-300">
                    <Trophy className="h-3 w-3" />+{latest.gameDrop.stormBladeChallenge.bonusXp} XP
                  </span>
                </div>
                <div className="mt-2 text-base font-bold text-slate-950 dark:text-white">
                  {latest.gameDrop.stormBladeChallenge.playerFighter} vs{" "}
                  {latest.gameDrop.stormBladeChallenge.rivalFighter}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {latest.gameDrop.stormBladeChallenge.arenaTheme}
                </p>
                <p className="mt-2 sinhala-text text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {isSi
                    ? latest.gameDrop.stormBladeChallenge.ruleSi
                    : latest.gameDrop.stormBladeChallenge.ruleEn}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1322]">
                <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                  Robot Battle Arena
                </div>
                <div className="mt-2 text-base font-bold text-slate-950 dark:text-white">
                  {latest.gameDrop.robotArenaBoss.bossName}
                </div>
                <p className="mt-1 text-xs text-slate-500 capitalize dark:text-slate-400">
                  {latest.gameDrop.robotArenaBoss.aggression} · {latest.gameDrop.robotArenaBoss.hpMultiplier}× HP
                </p>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  {latest.gameDrop.robotArenaBoss.rewardEn}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1322]">
                <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  Space Battle · {latest.gameDrop.spaceSector.sectorCode}
                </div>
                <div className="mt-2 text-base font-bold text-slate-950 dark:text-white">
                  {latest.gameDrop.spaceSector.waveCount} Waves
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Target: {latest.gameDrop.spaceSector.targetScore} pts
                </p>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  {latest.gameDrop.spaceSector.hazardEn}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1322]">
                <div className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                  JARVIS Racing
                </div>
                <div className="mt-2 text-base font-bold text-slate-950 dark:text-white">
                  {latest.gameDrop.racingCircuit.trackName}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Target: {latest.gameDrop.racingCircuit.targetDistance}m · Nitro ×
                  {latest.gameDrop.racingCircuit.nitroBonus}
                </p>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  {latest.gameDrop.racingCircuit.hazardEn}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1322]">
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  JARVIS Puzzle
                </div>
                <div className="mt-2 text-base font-bold text-slate-950 tabular-nums dark:text-white">
                  {latest.gameDrop.puzzleSeed.gridSize}×{latest.gameDrop.puzzleSeed.gridSize} Grid
                </div>
                <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  Seed #{latest.gameDrop.puzzleSeed.seed}
                </p>
                <p className="mt-2 text-xs text-slate-600 tabular-nums dark:text-slate-300">
                  Target: {latest.gameDrop.puzzleSeed.targetMoves} moves
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1322]">
                <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  JARVIS Memory
                </div>
                <div className="mt-2 text-base font-bold text-slate-950 dark:text-white">
                  {latest.gameDrop.memoryTheme.themeName}
                </div>
                <p className="mt-2 text-xs text-slate-600 tabular-nums dark:text-slate-300">
                  Target Combo: {latest.gameDrop.memoryTheme.targetCombo}×
                </p>
              </div>
            </div>
          </section>

          {/* Verified Knowledge Digest */}
          <section>
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-950 dark:text-white">
              <Globe className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              <span>{isSi ? "සත්‍යාපිත දෛනික දැනුම" : "Verified Knowledge Digest"}</span>
            </h2>
            {latest.knowledge.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white/85 p-6 text-sm text-slate-600 backdrop-blur-sm dark:border-slate-800/80 dark:bg-[#0d1322]/84 dark:text-slate-400">
                {isSi
                  ? "අද දවසේ game missions ඉහළින් සූදානම් කර තිබෙනවා. නව දැනුම සාරාංශය ඊළඟ දෛනික යාවත්කාලීනයත් සමඟ මෙහි පළ වේ."
                  : "Today's featured game missions are live above. The next verified knowledge digest refreshes automatically with the daily update."}
              </div>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {latest.knowledge.map((item, idx) => {
                  const href = safeExternalUrl(item.sourceUrl);
                  return (
                    <article
                      key={`${latest.dateKey}-k-${idx}`}
                      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1322]"
                    >
                      <span className="text-[11px] font-semibold text-sky-600 dark:text-cyan-300">
                        {item.topic}
                      </span>
                      <h3 className="mt-1.5 text-sm font-bold text-slate-950 dark:text-white">
                        {isSi ? item.titleSi : item.titleEn}
                      </h3>
                      <p className="mt-2 flex-1 sinhala-text text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {isSi ? item.summarySi : item.summaryEn}
                      </p>
                      {href && (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 hover:underline dark:text-cyan-300"
                        >
                          <span className="truncate">{item.sourceTitle || "Source"}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Update History Archive */}
          <section>
            <h2 className="text-xl font-bold text-slate-950 dark:text-white">
              {isSi ? "දෛනික Update ඉතිහාසය" : "Update History Archive"}
            </h2>
            <div className="mt-4 divide-y divide-slate-200/80 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/85 backdrop-blur-sm dark:divide-slate-800/80 dark:border-slate-800/80 dark:bg-[#0d1322]/84">
              {entries.map((entry) => (
                <div
                  key={entry.dateKey}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                        {entry.dateKey}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-sky-700 dark:text-sky-400">
                        {sourceLabel(entry.sourceMode)}
                      </span>
                    </div>
                    <div className="mt-1 truncate font-medium text-slate-800 dark:text-slate-200">
                      {isSi ? entry.titleSi : entry.titleEn}
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    <div>
                      {entry.gameDrop.stormBladeChallenge.playerFighter} vs{" "}
                      {entry.gameDrop.stormBladeChallenge.rivalFighter}
                    </div>
                    <div>
                      {entry.knowledge.length} facts · {entry.sources.length} sources
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
