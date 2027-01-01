import {
  getNextColomboScheduleIso,
  readEvolutionHistory,
} from "../_lib/dailyEvolution.js";

interface ServerlessReq {
  query?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default function handler(req: ServerlessReq, res: ServerlessRes) {
  res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
  const rawLimit = Array.isArray(req.query?.limit) ? req.query?.limit[0] : req.query?.limit;
  const parsedLimit = Number.parseInt(rawLimit || "30", 10);
  const limit = Number.isFinite(parsedLimit) ? Math.max(1, Math.min(60, parsedLimit)) : 30;
  const history = readEvolutionHistory(limit);
  res.status(200).json({
    ok: true,
    ...history,
    nextScheduledRunUtc: getNextColomboScheduleIso(),
  });
}
