import { useEffect, useMemo, useState } from "react";

export function decodeSvgDataUrl(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return "";
  const header = dataUrl.slice(0, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  try {
    if (header.includes(";base64")) {
      const binary = atob(body);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new TextDecoder("utf-8").decode(bytes);
    }
    return decodeURIComponent(body);
  } catch {
    return "";
  }
}

interface SvgArtworkPreviewProps {
  src: string;
  alt: string;
  className?: string;
  onClick?: () => void;
}

export function SvgArtworkPreview({
  src,
  alt,
  className = "",
  onClick,
}: SvgArtworkPreviewProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [src]);

  const isSvg = src.startsWith("data:image/svg+xml");

  const sandboxHtml = useMemo(() => {
    if (!failed || !isSvg) return "";
    const raw = decodeSvgDataUrl(src);
    if (!raw) return "";
    return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:100%;height:100%;background:#070b14;display:flex;align-items:center;justify-content:center;overflow:hidden}svg{max-width:100%;max-height:100%;width:100%;height:100%}</style></head><body>${raw}</body></html>`;
  }, [failed, isSvg, src]);

  if (failed && sandboxHtml) {
    return (
      <div
        onClick={onClick}
        className={`relative w-full overflow-hidden bg-slate-950 ${onClick ? "cursor-zoom-in" : ""} ${className}`}
        style={{ aspectRatio: "16 / 9" }}
      >
        <iframe
          title={alt}
          srcDoc={sandboxHtml}
          sandbox=""
          className="pointer-events-none h-full w-full border-0"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden ${className}`}
      onClick={onClick}
    >
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className="flex min-h-[220px] w-full animate-pulse items-center justify-center bg-gradient-to-br from-slate-900 via-sky-950/60 to-slate-900"
        >
          <span className="text-xs font-medium text-sky-200/70">
            Rendering artwork...
          </span>
        </div>
      )}
      <img
        src={src}
        alt=""
        aria-label={alt}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(true);
          setFailed(true);
        }}
        className={`block max-h-[520px] w-full object-contain transition-opacity duration-300 ${
          loaded ? "opacity-100" : "h-0 opacity-0"
        } ${onClick ? "cursor-zoom-in" : ""}`}
      />
    </div>
  );
}
