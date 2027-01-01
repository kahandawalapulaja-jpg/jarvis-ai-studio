import { getUptimeSeconds } from "./_lib/aiReliability.js";

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  json: (data: unknown) => void;
}

export default function handler(_req: unknown, res: ServerlessRes) {
  res.status(200).json({
    ok: true,
    version: "2.2.0",
    uptimeSeconds: getUptimeSeconds(),
  });
}
