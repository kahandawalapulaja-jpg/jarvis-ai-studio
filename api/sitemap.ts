interface ServerlessReq {
  headers?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  send: (body: string) => void;
  setHeader: (name: string, value: string) => void;
}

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

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res
    .status(200)
    .send(
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url><url><loc>${origin}/app</loc><changefreq>monthly</changefreq><priority>0.9</priority></url></urlset>`
    );
}
