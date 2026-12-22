import React from "react";

interface MarkdownContentProps {
  markdown: string;
  className?: string;
}

function isSafeHref(href: string): boolean {
  const trimmed = href.trim().toLowerCase();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("./")
  );
}

/**
 * Pure-React inline markdown renderer (zero dangerouslySetInnerHTML).
 * Handles: **bold**, *italic*, _italic_, `code`, and [label](url).
 */
export function renderInlineMarkdown(text: string, keyPrefix = "inl"): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Order matters: code, links, bold+italic, bold, italic (* or _), plain
  const tokenRegex =
    /(`[^`]+`)|(\[[^\]]+\]\([^)]+\))|(\*\*\*[^*]+\*\*\*)|(\*\*[^*]+\*\*)|(\*[^*\n]+\*)|((?<![A-Za-z0-9])_[^_\n]+_(?![A-Za-z0-9]))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    const key = `${keyPrefix}-${tokenIdx++}`;

    if (match[1]) {
      // Inline code
      nodes.push(
        <code
          key={key}
          className="font-mono-code rounded px-1.5 py-0.5 text-[0.88em]"
          style={{
            backgroundColor: "var(--bg-surface-elevated)",
            color: "var(--accent-brass)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (match[2]) {
      // Link [label](url)
      const splitIdx = raw.indexOf("](");
      const label = raw.slice(1, splitIdx);
      const href = raw.slice(splitIdx + 2, -1);
      if (isSafeHref(href)) {
        const external = href.startsWith("http://") || href.startsWith("https://");
        nodes.push(
          <a
            key={key}
            href={href}
            target={external ? "_blank" : undefined}
            rel={external ? "noopener noreferrer" : undefined}
            className="underline decoration-dotted underline-offset-4 transition-colors hover:opacity-80"
            style={{ color: "var(--accent-brass)" }}
          >
            {renderInlineMarkdown(label, `${key}-l`)}
          </a>
        );
      } else {
        nodes.push(renderInlineMarkdown(label, `${key}-lt`));
      }
    } else if (match[3]) {
      nodes.push(
        <strong key={key} className="font-semibold" style={{ color: "var(--ink-primary)" }}>
          <em>{renderInlineMarkdown(raw.slice(3, -3), `${key}-bi`)}</em>
        </strong>
      );
    } else if (match[4]) {
      nodes.push(
        <strong key={key} className="font-semibold" style={{ color: "var(--ink-primary)" }}>
          {renderInlineMarkdown(raw.slice(2, -2), `${key}-b`)}
        </strong>
      );
    } else if (match[5] || match[6]) {
      nodes.push(
        <em key={key} className="italic">
          {renderInlineMarkdown(raw.slice(1, -1), `${key}-i`)}
        </em>
      );
    }

    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

type Block =
  | { type: "heading"; level: 1 | 2 | 3 | 4; text: string }
  | { type: "hr" }
  | { type: "code"; lang: string; code: string }
  | { type: "blockquote"; lines: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "paragraph"; lines: string[] };

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\|?[\s:-]+(?:\|[\s:-]+)+\|?$/.test(line.trim());
}

function parseMarkdownBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: "code", lang, code: codeLines.join("\n") });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length as 1 | 2 | 3 | 4,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    // Markdown table
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|") && lines[i].trim() !== "") {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const bqLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        bqLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "blockquote", lines: bqLines });
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    // Paragraph
    const pLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("#") &&
      !lines[i].trim().startsWith(">") &&
      !lines[i].trim().startsWith("```") &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: "paragraph", lines: pLines });
  }

  return blocks;
}

/**
 * Safe pure-React markdown renderer for comparative essays and book blueprint previews.
 */
export function MarkdownContent({ markdown, className = "" }: MarkdownContentProps) {
  const blocks = parseMarkdownBlocks(markdown);

  return (
    <div className={`space-y-5 ${className}`}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case "hr":
            return <div key={idx} className="archive-rule my-6" />;
          case "heading": {
            if (block.level === 1) {
              return (
                <h1
                  key={idx}
                  className="font-display text-3xl sm:text-4xl font-semibold pt-2 leading-tight"
                  style={{ color: "var(--ink-primary)" }}
                >
                  {renderInlineMarkdown(block.text, `h1-${idx}`)}
                </h1>
              );
            }
            if (block.level === 2) {
              return (
                <h2
                  key={idx}
                  className="font-display text-2xl sm:text-3xl font-semibold pt-4 pb-1 border-b"
                  style={{
                    color: "var(--ink-primary)",
                    borderColor: "var(--border-hairline)",
                  }}
                >
                  {renderInlineMarkdown(block.text, `h2-${idx}`)}
                </h2>
              );
            }
            if (block.level === 3) {
              return (
                <h3
                  key={idx}
                  className="font-display text-xl font-semibold pt-3"
                  style={{ color: "var(--accent-brass)" }}
                >
                  {renderInlineMarkdown(block.text, `h3-${idx}`)}
                </h3>
              );
            }
            return (
              <h4
                key={idx}
                className="font-mono-code text-xs uppercase tracking-widest pt-2 font-semibold"
                style={{ color: "var(--ink-secondary)" }}
              >
                {renderInlineMarkdown(block.text, `h4-${idx}`)}
              </h4>
            );
          }
          case "code":
            return (
              <pre
                key={idx}
                className="overflow-x-auto rounded-lg border p-4 font-mono-code text-xs leading-relaxed"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-hairline)",
                  color: "var(--ink-primary)",
                }}
              >
                <code>{block.code}</code>
              </pre>
            );
          case "blockquote":
            return (
              <blockquote
                key={idx}
                className="rounded-r-lg border-l-2 px-5 py-3.5 text-[0.97em] leading-relaxed italic"
                style={{
                  borderColor: "var(--accent-brass)",
                  backgroundColor: "var(--bg-surface-subtle)",
                  color: "var(--ink-secondary)",
                }}
              >
                {block.lines.map((l, li) => (
                  <p key={li} className={li > 0 ? "mt-2" : ""}>
                    {renderInlineMarkdown(l, `bq-${idx}-${li}`)}
                  </p>
                ))}
              </blockquote>
            );
          case "ul":
            return (
              <ul
                key={idx}
                className="space-y-2 pl-5 list-disc"
                style={{ color: "var(--ink-primary)" }}
              >
                {block.items.map((item, li) => (
                  <li key={li} className="leading-relaxed pl-1 marker:text-[var(--accent-brass)]">
                    {renderInlineMarkdown(item, `ul-${idx}-${li}`)}
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol
                key={idx}
                className="space-y-2 pl-5 list-decimal"
                style={{ color: "var(--ink-primary)" }}
              >
                {block.items.map((item, li) => (
                  <li
                    key={li}
                    className="leading-relaxed pl-1 marker:font-mono-code marker:text-[var(--accent-brass)]"
                  >
                    {renderInlineMarkdown(item, `ol-${idx}-${li}`)}
                  </li>
                ))}
              </ol>
            );
          case "table":
            return (
              <div
                key={idx}
                className="overflow-x-auto rounded-lg border"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr
                      style={{
                        backgroundColor: "var(--bg-surface-elevated)",
                        borderBottom: "1px solid var(--border-hairline)",
                      }}
                    >
                      {block.headers.map((h, hi) => (
                        <th
                          key={hi}
                          className="px-3.5 py-2.5 text-left font-mono-code text-xs uppercase tracking-wider font-semibold"
                          style={{ color: "var(--accent-brass)" }}
                        >
                          {renderInlineMarkdown(h, `th-${idx}-${hi}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, ri) => (
                      <tr
                        key={ri}
                        style={{
                          borderTop:
                            ri > 0 ? "1px solid var(--border-subtle)" : undefined,
                          backgroundColor:
                            ri % 2 === 1 ? "var(--bg-surface-subtle)" : "var(--bg-surface)",
                        }}
                      >
                        {row.map((cell, ci) => (
                          <td
                            key={ci}
                            className="px-3.5 py-2.5 align-top leading-relaxed"
                            style={{ color: "var(--ink-secondary)" }}
                          >
                            {renderInlineMarkdown(cell, `td-${idx}-${ri}-${ci}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "paragraph":
          default:
            return (
              <p
                key={idx}
                className="text-[1.0625rem] leading-[1.82] font-normal"
                style={{ color: "var(--ink-primary)" }}
              >
                {renderInlineMarkdown(block.lines.join(" "), `p-${idx}`)}
              </p>
            );
        }
      })}
    </div>
  );
}
