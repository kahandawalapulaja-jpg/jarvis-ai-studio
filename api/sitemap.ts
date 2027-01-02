interface ServerlessReq {
  headers?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  send: (body: string) => void;
  setHeader: (name: string, value: string) => void;
}

const SITEMAP_ROUTES: Array<{ path: string; changefreq: string; priority: string }> = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/app", changefreq: "weekly", priority: "0.95" },
  { path: "/images", changefreq: "weekly", priority: "0.85" },
  { path: "/games", changefreq: "weekly", priority: "0.85" },
  { path: "/updates", changefreq: "daily", priority: "0.8" },
  { path: "/features", changefreq: "monthly", priority: "0.8" },
  { path: "/download", changefreq: "monthly", priority: "0.85" },
  { path: "/about", changefreq: "monthly", priority: "0.75" },
  { path: "/contact", changefreq: "yearly", priority: "0.6" },
  { path: "/privacy", changefreq: "yearly", priority: "0.4" },
  { path: "/terms", changefreq: "yearly", priority: "0.4" },
];

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export default function handler(req: ServerlessReq, res: ServerlessRes) {
  const configured = (process.env.PUBLIC_SITE_URL || "").replace(/\/+$/, "");
  const protoHeader = req.headers?.["x-forwarded-proto"];
  const hostHeader = req.headers?.["x-forwarded-host"] || req.headers?.host;
  const proto =
    typeof protoHeader === "string"
      ? protoHeader.split(",")[0].trim()
      : "https";
  const host =
    typeof hostHeader === "string"
      ? hostHeader.split(",")[0].trim()
      : "localhost";
  const origin = escapeXml(configured || `${proto}://${host}`);

  const urls = SITEMAP_ROUTES.map(
    (entry) =>
      `<url><loc>${origin}${entry.path}</loc><changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`
  ).join("");

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res
    .status(200)
    .send(
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`
    );
}
