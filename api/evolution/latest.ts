import {
  getNextColomboScheduleIso,
  readLatestEvolution,
} from "../_lib/dailyEvolution.ts";

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default function handler(_req: unknown, res: ServerlessRes) {
  res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
  const latest = readLatestEvolution();
  res.status(200).json({
    ok: true,
    latest,
    nextScheduledRunUtc: getNextColomboScheduleIso(),
    scheduleLabel: "12:05 AM Asia/Colombo (daily)",
    cronUtc: "35 18 * * *",
  });
}
