import { loadAiConfig, verifyBearerToken } from "../_lib/aiReliability.js";

interface ServerlessReq {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export function buildPublicSystemStatus(authHeader?: string | string[]) {
  const config = loadAiConfig();
  const cronSecret = (process.env.CRON_SECRET || "").trim();
  const metricsToken = config.metricsToken;
  const authorized =
    (metricsToken && verifyBearerToken(authHeader, metricsToken)) ||
    (cronSecret && verifyBearerToken(authHeader, cronSecret));

  if (!authorized) {
    return {
      ok: true,
      status: "ready",
      scheduleLocal: "12:05 AM Asia/Colombo",
    };
  }

  return {
    ok: true,
    status: "ready",
    geminiKeyConfigured: Boolean(config.geminiApiKey),
    secondaryAiConfigured: config.secondary.enabled,
    secondaryProvider: config.secondary.enabled ? config.secondary.provider : null,
    cronSecretConfigured: Boolean(cronSecret),
    models: {
      chat: config.primaryModel,
      search: config.searchModel,
      image: config.imageModel,
    },
    scheduleUtc: "35 18 * * *",
    scheduleLocal: "12:05 AM Asia/Colombo",
    environment: process.env.NODE_ENV === "production" ? "production" : "development",
  };
}

export default function handler(req: ServerlessReq, res: ServerlessRes) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.status(405).json({ detail: "Method not allowed." });
    return;
  }
  res.status(200).json(buildPublicSystemStatus(req.headers?.authorization));
}
