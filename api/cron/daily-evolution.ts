import { verifyBearerToken } from "../_lib/aiReliability.js";
import {
  getNextColomboScheduleIso,
  runDailyEvolution,
} from "../_lib/dailyEvolution.js";

interface ServerlessReq {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" && req.method !== "POST") {
    res.status(405).json({ detail: "Method not allowed." });
    return;
  }

  const cronSecret = (process.env.CRON_SECRET || "").trim();
  if (!cronSecret) {
    res.status(503).json({
      detail: "Daily evolution scheduler is not configured yet (missing CRON_SECRET).",
    });
    return;
  }

  if (!verifyBearerToken(req.headers?.authorization, cronSecret)) {
    res.status(401).json({ detail: "Unauthorized." });
    return;
  }

  const forceRaw = req.query?.force;
  const force =
    forceRaw === "1" ||
    forceRaw === "true" ||
    (Array.isArray(forceRaw) && forceRaw[0] === "true");

  try {
    const result = await runDailyEvolution({
      force,
      // Vercel serverless functions have read-only deployment fs except /tmp;
      // GitHub Actions persists to data/evolution/*.json in the repo.
      persist: process.env.VERCEL !== "1",
    });

    res.status(200).json({
      ok: true,
      skipped: result.skipped,
      dateKey: result.record.dateKey,
      sourceMode: result.record.sourceMode,
      modelUsed: result.record.modelUsed,
      knowledgeCount: result.record.knowledge.length,
      sourceCount: result.record.sources.length,
      featuredGame: result.record.gameDrop.featuredGame,
      historyCount: result.historyCount,
      nextScheduledRunUtc: getNextColomboScheduleIso(),
      persistedToDisk: process.env.VERCEL !== "1",
      record: result.record,
    });
  } catch (err) {
    res.status(500).json({
      ok: false,
      detail: err instanceof Error ? err.message : "Daily evolution execution failed.",
    });
  }
}
