import React, { useState } from "react";
import { Check, Copy, Download, Eye, X } from "lucide-react";

interface CodeBlockProps {
  language: string;
  code: string;
}

const CODE_KEYWORDS = new Set([
  "def",
  "class",
  "return",
  "import",
  "from",
  "as",
  "if",
  "elif",
  "else",
  "for",
  "while",
  "try",
  "except",
  "finally",
  "with",
  "True",
  "False",
  "None",
  "const",
  "let",
  "var",
  "function",
  "async",
  "await",
  "export",
  "default",
  "interface",
  "type",
  "new",
  "this",
  "true",
  "false",
  "null",
  "undefined",
  "SELECT",
  "FROM",
  "WHERE",
  "INSERT",
  "INTO",
  "UPDATE",
  "DELETE",
  "CREATE",
  "TABLE",
  "JOIN",
  "ORDER",
  "BY",
  "GROUP",
  "AND",
  "OR",
  "NOT",
  "in",
  "of",
  "switch",
  "case",
  "break",
  "continue",
  "throw",
  "catch",
]);

function highlightCodeLine(line: string, lineKey: string): React.ReactNode {
  const tokens: React.ReactNode[] = [];
  const pattern =
    /(\/\/.*$|#.*$|--.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(line.slice(lastIndex, match.index));
    }
    const key = `${lineKey}-${idx++}`;
    if (match[1]) {
      tokens.push(
        <span key={key} className="text-slate-500 italic">
          {match[1]}
        </span>
      );
    } else if (match[2]) {
      tokens.push(
        <span key={key} className="text-emerald-400">
          {match[2]}
        </span>
      );
    } else if (match[3]) {
      tokens.push(
        <span key={key} className="text-amber-300">
          {match[3]}
        </span>
      );
    } else if (match[4]) {
      const word = match[4];
      if (CODE_KEYWORDS.has(word)) {
        tokens.push(
          <span key={key} className="text-sky-300 font-medium">
            {word}
          </span>
        );
      } else {
        tokens.push(word);
      }
    }
    lastIndex = pattern.lastIndex;
  }
  if (lastIndex < line.length) {
    tokens.push(line.slice(lastIndex));
  }
  return tokens;
}

function canPreviewLanguage(language: string): "html" | "svg" | null {
  const norm = language.trim().toLowerCase();
  if (norm === "html" || norm === "htm") return "html";
  if (norm === "svg") return "svg";
  return null;
}

function fileExtForLanguage(language: string): string {
  const map: Record<string, string> = {
    javascript: "js",
    js: "js",
    typescript: "ts",
    ts: "ts",
    tsx: "tsx",
    jsx: "jsx",
    python: "py",
    py: "py",
    html: "html",
    htm: "html",
    css: "css",
    svg: "svg",
    json: "json",
    sql: "sql",
    java: "java",
    cpp: "cpp",
    c: "c",
    bash: "sh",
    sh: "sh",
    markdown: "md",
    md: "md",
  };
  return map[language.trim().toLowerCase()] || "txt";
}

function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const previewKind = canPreviewLanguage(language);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const ext = fileExtForLanguage(language);
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `jarvis-snippet.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lines = code.split("\n");
  const previewSrcDoc =
    previewKind === "svg"
      ? `<!doctype html><html><body style="margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#0f172a;padding:16px;">${code}</body></html>`
      : code;

  return (
    <>
      <div className="my-3 overflow-hidden rounded-xl border border-slate-300/80 bg-[#0b1120] dark:border-slate-700/70">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs text-slate-400">
          <span className="font-mono lowercase">{language || "code"}</span>
          <div className="flex items-center gap-1">
            {previewKind && code.trim().length > 0 && (
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-300 transition-colors hover:bg-sky-500/25 hover:text-sky-200"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Preview</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownload}
              aria-label="Download code snippet"
              title="Download snippet"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
        <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-slate-200">
          <code>
            {lines.map((line, i) => (
              <React.Fragment key={i}>
                {i > 0 && "\n"}
                {highlightCodeLine(line, `l-${i}`)}
              </React.Fragment>
            ))}
          </code>
        </pre>
      </div>

      {previewOpen && previewKind && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="flex h-[82vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#0b1120]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-sky-400" />
                <span className="font-semibold text-white">
                  Live Sandboxed {previewKind.toUpperCase()} Preview
                </span>
                <span className="hidden text-slate-500 sm:inline">
                  Isolated from app data
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close live preview"
                className="rounded-lg bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <iframe
              title="Sandboxed code preview"
              sandbox={previewKind === "svg" ? "" : "allow-scripts"}
              srcDoc={previewSrcDoc}
              className="h-full w-full flex-1 bg-white"
            />
          </div>
        </div>
      )}
    </>
  );
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern =
    /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${partIdx++}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong
          key={key}
          className="font-semibold text-slate-950 dark:text-white"
        >
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[0.9em] text-sky-700 dark:bg-slate-800/90 dark:text-sky-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(token);
      if (linkMatch) {
        nodes.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-700 underline decoration-sky-500/40 underline-offset-2 transition-colors hover:text-sky-600 dark:text-sky-400 dark:hover:text-sky-300"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key} className="italic text-slate-700 dark:text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      nodes.push(token);
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?[\s:-]+\|[\s|:-]+\|?$/.test(trimmed);
}

function renderTextBlock(block: string, blockKey: string): React.ReactNode {
  const lines = block.split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^([-*_]){3,}$/.test(trimmed)) {
      elements.push(
        <hr
          key={`${blockKey}-hr-${i}`}
          className="my-4 border-slate-200 dark:border-slate-800"
        />
      );
      i += 1;
      continue;
    }

    // GFM Table
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableRow(lines[i]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|")) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      elements.push(
        <div
          key={`${blockKey}-tbl-${i}`}
          className="my-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800"
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/70">
                {headers.map((h, hIdx) => (
                  <th
                    key={hIdx}
                    className="px-3.5 py-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {renderInline(h, `${blockKey}-th-${i}-${hIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="bg-white transition-colors hover:bg-slate-50 dark:bg-[#0b101b] dark:hover:bg-slate-900/50"
                >
                  {headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3.5 py-2.5 text-slate-700 tabular-nums dark:text-slate-300"
                    >
                      {renderInline(
                        row[cIdx] || "",
                        `${blockKey}-td-${i}-${rIdx}-${cIdx}`
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      elements.push(
        <blockquote
          key={`${blockKey}-bq-${i}`}
          className="my-3 rounded-xl border border-slate-200 bg-slate-100/60 px-4 py-3 text-slate-700 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300"
        >
          {quoteLines.map((ql, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <br />}
              {renderInline(ql, `${blockKey}-bqi-${i}-${idx}`)}
            </React.Fragment>
          ))}
        </blockquote>
      );
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = renderInline(headingMatch[2], `${blockKey}-h-${i}`);
      if (level <= 2) {
        elements.push(
          <h3
            key={`${blockKey}-h-${i}`}
            className="mt-4 mb-2 text-lg font-semibold text-slate-950 dark:text-white"
          >
            {content}
          </h3>
        );
      } else {
        elements.push(
          <h4
            key={`${blockKey}-h-${i}`}
            className="mt-3 mb-1.5 text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            {content}
          </h4>
        );
      }
      i += 1;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i += 1;
      }
      elements.push(
        <ul
          key={`${blockKey}-ul-${i}`}
          className="my-2 ml-5 list-disc space-y-1.5 text-slate-700 marker:text-sky-600/70 dark:text-slate-200 dark:marker:text-sky-400/70"
        >
          {items.map((item, idx) => (
            <li key={`${blockKey}-li-${idx}`} className="sinhala-text">
              {renderInline(item, `${blockKey}-li-${i}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      elements.push(
        <ol
          key={`${blockKey}-ol-${i}`}
          className="my-2 ml-5 list-decimal space-y-1.5 text-slate-700 marker:text-sky-600/80 dark:text-slate-200 dark:marker:text-sky-400/80"
        >
          {items.map((item, idx) => (
            <li key={`${blockKey}-oli-${idx}`} className="sinhala-text">
              {renderInline(item, `${blockKey}-oli-${i}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^([-*_]){3,}$/.test(lines[i].trim()) &&
      !/^>\s?/.test(lines[i].trim()) &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !(
        lines[i].trim().includes("|") &&
        i + 1 < lines.length &&
        isTableSeparator(lines[i + 1])
      )
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    elements.push(
      <p
        key={`${blockKey}-p-${i}`}
        className="my-2 sinhala-text text-slate-700 dark:text-slate-200"
      >
        {paraLines.map((pLine, idx) => (
          <React.Fragment key={`${blockKey}-pl-${idx}`}>
            {idx > 0 && <br />}
            {renderInline(pLine, `${blockKey}-pi-${i}-${idx}`)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return elements;
}

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const parts: React.ReactNode[] = [];
  const fencePattern = /```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = fencePattern.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <React.Fragment key={`txt-${idx}`}>
          {renderTextBlock(content.slice(lastIndex, match.index), `b-${idx}`)}
        </React.Fragment>
      );
      idx += 1;
    }
    parts.push(
      <CodeBlock
        key={`code-${idx}`}
        language={match[1]}
        code={match[2].replace(/\n$/, "")}
      />
    );
    idx += 1;
    lastIndex = fencePattern.lastIndex;
  }

  if (lastIndex < content.length) {
    const tail = content.slice(lastIndex);
    // Render an in-progress fenced code block smoothly while streaming
    const openFenceMatch = /^```([a-zA-Z0-9_+-]*)\n([\s\S]*)$/.exec(
      tail.slice(tail.indexOf("```"))
    );
    const fencePos = tail.indexOf("```");
    if (fencePos !== -1 && openFenceMatch) {
      const before = tail.slice(0, fencePos);
      if (before.trim()) {
        parts.push(
          <React.Fragment key={`txt-${idx}`}>
            {renderTextBlock(before, `b-${idx}`)}
          </React.Fragment>
        );
        idx += 1;
      }
      parts.push(
        <CodeBlock
          key={`code-${idx}`}
          language={openFenceMatch[1]}
          code={openFenceMatch[2]}
        />
      );
    } else {
      parts.push(
        <React.Fragment key={`txt-${idx}`}>
          {renderTextBlock(tail, `b-${idx}`)}
        </React.Fragment>
      );
    }
  }

  return <div className="space-y-1 text-[15px]">{parts}</div>;
}
