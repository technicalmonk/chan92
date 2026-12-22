import { inflateRawSync, inflateSync } from "node:zlib";

export interface TextChunk {
  chunkIndex: number;
  chapterTitle: string | null;
  content: string;
  tokenCount: number;
}

export interface ChunkTextOptions {
  maxChars?: number;
  overlapChars?: number;
}

export type BufferSourceType = "pdf" | "epub" | "txt" | "md";

const DEFAULT_MAX_CHARS = 1800;
const DEFAULT_OVERLAP_CHARS = 200;
const MIN_BINARY_READABLE_CHARS = 40;

const MARKDOWN_HEADING_RE = /^#{1,6}\s+(.+?)\s*#*$/;
const CHAPTER_HEADING_RE =
  /^(?:chapter|ch\.?)\s+(?:\d+|[ivxlcdm]+)(?:[\s:.\-\u2013\u2014]+.*)?$/i;
const PART_HEADING_RE =
  /^(?:part|book|section)\s+(?:\d+|[ivxlcdm]+)(?:[\s:.\-\u2013\u2014]+.*)?$/i;
const SPECIAL_SECTION_RE =
  /^(?:prologue|epilogue|introduction|preface|foreword|afterword|conclusion|appendix(?:\s+[a-z0-9]+)?)(?:[\s:.\-\u2013\u2014]+.*)?$/i;

const NAMED_HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "\u2013",
  mdash: "\u2014",
  hellip: "\u2026",
  lsquo: "\u2018",
  rsquo: "\u2019",
  ldquo: "\u201C",
  rdquo: "\u201D",
  bull: "\u2022",
  middot: "\u00B7",
  copy: "\u00A9",
  reg: "\u00AE",
  trade: "\u2122",
  laquo: "\u00AB",
  raquo: "\u00BB",
};

function estimateTokenCount(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

function detectHeading(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 140) return null;

  const mdMatch = MARKDOWN_HEADING_RE.exec(trimmed);
  if (mdMatch?.[1]) {
    return mdMatch[1].trim();
  }

  if (
    CHAPTER_HEADING_RE.test(trimmed) ||
    PART_HEADING_RE.test(trimmed) ||
    SPECIAL_SECTION_RE.test(trimmed)
  ) {
    return trimmed;
  }

  return null;
}

function splitLongParagraph(paragraph: string, maxChars: number): string[] {
  if (paragraph.length <= maxChars) return [paragraph];

  const pieces: string[] = [];
  let remaining = paragraph.trim();

  while (remaining.length > maxChars) {
    const window = remaining.slice(0, maxChars);

    // Prefer sentence boundary in the latter half of the window
    let splitAt = -1;
    const sentenceEndRe = /[.!?]["')\]]?\s+/g;
    let match: RegExpExecArray | null = null;
    while ((match = sentenceEndRe.exec(window)) !== null) {
      const candidate = match.index + match[0].length;
      if (candidate >= Math.floor(maxChars * 0.45)) {
        splitAt = candidate;
      }
    }

    // Fall back to word boundary
    if (splitAt === -1) {
      const lastSpace = window.lastIndexOf(" ");
      if (lastSpace >= Math.floor(maxChars * 0.35)) {
        splitAt = lastSpace + 1;
      }
    }

    // Hard split as last resort
    if (splitAt === -1) {
      splitAt = maxChars;
    }

    const head = remaining.slice(0, splitAt).trim();
    if (head) pieces.push(head);
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) pieces.push(remaining);
  return pieces;
}

function getOverlapSuffix(text: string, overlapChars: number): string {
  if (overlapChars <= 0 || text.length === 0) return "";
  if (text.length <= overlapChars) return text;

  const rawTail = text.slice(text.length - overlapChars);
  const firstSpace = rawTail.indexOf(" ");
  if (firstSpace > 0 && firstSpace < Math.floor(overlapChars * 0.5)) {
    return rawTail.slice(firstSpace + 1).trim();
  }
  return rawTail.trim();
}

export function chunkText(
  text: string,
  opts?: ChunkTextOptions
): TextChunk[] {
  const maxChars = Math.max(200, Math.floor(opts?.maxChars ?? DEFAULT_MAX_CHARS));
  const overlapChars = Math.max(
    0,
    Math.min(
      Math.floor(opts?.overlapChars ?? DEFAULT_OVERLAP_CHARS),
      Math.floor(maxChars * 0.4)
    )
  );

  const normalized = text
    .replace(/\r\n?/g, "\n")
    .replace(/\u0000/g, "")
    .trim();

  if (!normalized) return [];

  // Break into logical blocks while isolating heading lines so they always start cleanly
  const rawParagraphs = normalized
    .split(/\n[ \t]*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  interface Block {
    heading: string | null;
    text: string;
  }

  const blocks: Block[] = [];
  for (const para of rawParagraphs) {
    const lines = para.split("\n");
    let buffer: string[] = [];

    const flushBuffer = () => {
      const joined = buffer
        .map((l) => l.trim())
        .filter(Boolean)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (joined) {
        blocks.push({ heading: null, text: joined });
      }
      buffer = [];
    };

    for (const line of lines) {
      const heading = detectHeading(line);
      if (heading) {
        flushBuffer();
        blocks.push({ heading, text: line.trim() });
      } else {
        buffer.push(line);
      }
    }
    flushBuffer();
  }

  const chunks: TextChunk[] = [];
  let currentChapter: string | null = null;
  let currentParts: string[] = [];
  let currentLen = 0;

  const pushChunk = (chapterTitle: string | null, content: string) => {
    const cleaned = content.trim();
    if (!cleaned) return;
    chunks.push({
      chunkIndex: chunks.length,
      chapterTitle,
      content: cleaned,
      tokenCount: estimateTokenCount(cleaned),
    });
  };

  const flushCurrent = (withOverlap: boolean): string => {
    if (currentParts.length === 0) return "";
    const content = currentParts.join("\n\n").trim();
    pushChunk(currentChapter, content);
    currentParts = [];
    currentLen = 0;
    return withOverlap ? getOverlapSuffix(content, overlapChars) : "";
  };

  for (const block of blocks) {
    if (block.heading !== null) {
      // Flush previous chapter's accumulated content before switching chapters
      if (currentParts.length > 0 && currentLen >= Math.floor(maxChars * 0.2)) {
        flushCurrent(false);
      }
      currentChapter = block.heading;
      const headingLine = block.text;
      if (currentParts.length === 0) {
        currentParts.push(headingLine);
        currentLen = headingLine.length;
      } else if (currentLen + 2 + headingLine.length <= maxChars) {
        currentParts.push(headingLine);
        currentLen += 2 + headingLine.length;
      } else {
        flushCurrent(false);
        currentParts.push(headingLine);
        currentLen = headingLine.length;
      }
      continue;
    }

    const segments = splitLongParagraph(block.text, maxChars);
    for (const seg of segments) {
      const sepLen = currentParts.length > 0 ? 2 : 0;
      if (currentParts.length > 0 && currentLen + sepLen + seg.length > maxChars) {
        const overlap = flushCurrent(true);
        if (overlap && overlap.length + 2 + seg.length <= maxChars) {
          currentParts.push(overlap);
          currentLen = overlap.length;
        }
      }

      const addedSep = currentParts.length > 0 ? 2 : 0;
      currentParts.push(seg);
      currentLen += addedSep + seg.length;
    }
  }

  flushCurrent(false);
  return chunks;
}

function decodeHtmlEntities(input: string): string {
  return input.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (match, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      const code = Number.parseInt(entity.slice(2), 16);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        return String.fromCodePoint(code);
      }
      return match;
    }
    if (entity.startsWith("#")) {
      const code = Number.parseInt(entity.slice(1), 10);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        return String.fromCodePoint(code);
      }
      return match;
    }
    return NAMED_HTML_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

export function extractTextFromHtml(html: string): {
  title: string | null;
  text: string;
} {
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const rawTitle = titleMatch?.[1]
    ? decodeHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, " "))
        .replace(/\s+/g, " ")
        .trim()
    : null;
  const title = rawTitle && rawTitle.length > 0 ? rawTitle : null;

  let cleaned = html
    // Remove HTML comments
    .replace(/<!--[\s\S]*?-->/g, " ")
    // Strip non-content boilerplate containers
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, " ")
    .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, " ")
    .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi, " ")
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, " ");

  // Convert heading tags into Markdown-style headings so chunkText detects them
  cleaned = cleaned.replace(
    /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi,
    (_m, level: string, inner: string) => {
      const innerText = inner.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      if (!innerText) return "\n\n";
      const hashes = "#".repeat(Number(level));
      return `\n\n${hashes} ${innerText}\n\n`;
    }
  );

  // Preserve paragraph breaks for block-level tags
  cleaned = cleaned
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(
      /<\/?(?:p|div|section|article|main|aside|header|blockquote|li|ul|ol|tr|table|pre|hr|figure|figcaption|dt|dd)\b[^>]*>/gi,
      "\n\n"
    )
    // Strip remaining inline tags
    .replace(/<[^>]+>/g, " ");

  const decoded = decodeHtmlEntities(cleaned);

  // Normalize whitespace while preserving paragraph structure
  const text = decoded
    .replace(/\r\n?/g, "\n")
    .replace(/[\t\f\v\u00A0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/ {2,}/g, " ")
    .trim();

  return { title, text };
}

function countReadableChars(text: string): number {
  const matches = text.match(/[A-Za-z0-9\u00C0-\u024F\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF]/g);
  return matches ? matches.length : 0;
}

function unescapePdfString(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== "\\" || i + 1 >= raw.length) {
      out += ch;
      continue;
    }
    const next = raw[++i];
    switch (next) {
      case "n":
        out += "\n";
        break;
      case "r":
        out += "\r";
        break;
      case "t":
        out += "\t";
        break;
      case "b":
        out += "\b";
        break;
      case "f":
        out += "\f";
        break;
      case "(":
      case ")":
      case "\\":
        out += next;
        break;
      case "\n":
        break;
      case "\r":
        if (raw[i + 1] === "\n") i++;
        break;
      default: {
        if (next && next >= "0" && next <= "7") {
          let octal = next;
          for (let k = 0; k < 2 && i + 1 < raw.length; k++) {
            const c = raw[i + 1];
            if (c && c >= "0" && c <= "7") {
              octal += c;
              i++;
            } else {
              break;
            }
          }
          const code = Number.parseInt(octal, 8);
          if (code >= 32 && code <= 126) {
            out += String.fromCharCode(code);
          } else if (code === 10 || code === 13) {
            out += "\n";
          }
        } else if (next) {
          out += next;
        }
      }
    }
  }
  return out;
}

function extractPdfOperatorsText(content: string): string {
  const segments: string[] = [];
  const btEtRe = /BT\b([\s\S]*?)\bET/g;
  let blockMatch: RegExpExecArray | null = null;

  while ((blockMatch = btEtRe.exec(content)) !== null) {
    const block = blockMatch[1] ?? "";
    const parts: string[] = [];

    // Match (...) Tj or [...] TJ
    const tokenRe = /\((?:\\.|[^\\()])*\)\s*Tj|\[([\s\S]*?)\]\s*TJ/g;
    let tok: RegExpExecArray | null = null;
    while ((tok = tokenRe.exec(block)) !== null) {
      if (tok[1] !== undefined) {
        const innerStrRe = /\((?:\\.|[^\\()])*\)/g;
        let inner: RegExpExecArray | null = null;
        let joined = "";
        while ((inner = innerStrRe.exec(tok[1])) !== null) {
          joined += unescapePdfString(inner[0].slice(1, -1));
        }
        if (joined.trim()) parts.push(joined);
      } else {
        const lit = tok[0];
        const endParen = lit.lastIndexOf(")");
        if (endParen > 0) {
          const decoded = unescapePdfString(lit.slice(1, endParen));
          if (decoded.trim()) parts.push(decoded);
        }
      }
    }

    if (parts.length > 0) {
      segments.push(parts.join(" ").replace(/\s+/g, " ").trim());
    }
  }

  return segments.join("\n\n");
}

function extractPdfText(buffer: Uint8Array): string {
  const latin1 = Buffer.from(buffer).toString("latin1");
  const extractedSections: string[] = [];

  // 1) Try uncompressed PDF text operators directly
  const directOps = extractPdfOperatorsText(latin1);
  if (directOps.length > 0) {
    extractedSections.push(directOps);
  }

  // 2) Try inflating FlateDecode streams safely (bounded work for MVP safety)
  const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null = null;
  let inflatedCount = 0;

  while ((match = streamRe.exec(latin1)) !== null && inflatedCount < 250) {
    const streamBody = match[1];
    if (!streamBody || streamBody.length < 8 || streamBody.length > 2_000_000) {
      continue;
    }

    const rawBytes = Buffer.from(streamBody, "latin1");
    let inflated: Buffer | null = null;
    try {
      inflated = inflateSync(rawBytes);
    } catch {
      try {
        inflated = inflateRawSync(rawBytes);
      } catch {
        inflated = null;
      }
    }

    if (inflated) {
      inflatedCount++;
      const text = extractPdfOperatorsText(inflated.toString("latin1"));
      if (text.length > 0) {
        extractedSections.push(text);
      }
    }
  }

  const combined = extractedSections.join("\n\n").trim();
  if (countReadableChars(combined) >= MIN_BINARY_READABLE_CHARS) {
    return combined;
  }

  // 3) Fallback: extract readable text runs while filtering PDF structural noise
  return extractReadableTextRuns(buffer, true);
}

function extractEpubZipText(buffer: Uint8Array): string {
  // Minimal zero-dependency ZIP reader for EPUB XHTML/HTML/TXT entries
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const bytes = Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength);

  // Locate End of Central Directory (EOCD) signature 0x06054b50
  const maxCommentScan = Math.min(buffer.byteLength, 65557);
  let eocdOffset = -1;
  for (let i = buffer.byteLength - 22; i >= buffer.byteLength - maxCommentScan; i--) {
    if (i >= 0 && view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) return "";

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  if (cdOffset >= buffer.byteLength) return "";

  const textChunks: string[] = [];
  let cursor = cdOffset;
  const maxEntries = Math.min(totalEntries, 300);

  for (let entry = 0; entry < maxEntries; entry++) {
    if (cursor + 46 > buffer.byteLength) break;
    if (view.getUint32(cursor, true) !== 0x02014b50) break;

    const compressionMethod = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const fileNameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);

    const nameStart = cursor + 46;
    const nameEnd = nameStart + fileNameLength;
    if (nameEnd > buffer.byteLength) break;

    const fileName = bytes.subarray(nameStart, nameEnd).toString("utf8");
    cursor = nameEnd + extraLength + commentLength;

    const lower = fileName.toLowerCase();
    const isContentFile =
      lower.endsWith(".xhtml") ||
      lower.endsWith(".html") ||
      lower.endsWith(".htm") ||
      lower.endsWith(".txt");

    if (!isContentFile || lower.includes("nav.xhtml") || lower.includes("toc.")) {
      continue;
    }

    if (localHeaderOffset + 30 > buffer.byteLength) continue;
    if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;

    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > buffer.byteLength || compressedSize > 5_000_000) continue;

    const rawSlice = bytes.subarray(dataStart, dataEnd);
    let contentStr = "";
    try {
      if (compressionMethod === 0) {
        contentStr = rawSlice.toString("utf8");
      } else if (compressionMethod === 8) {
        contentStr = inflateRawSync(rawSlice).toString("utf8");
      } else {
        continue;
      }
    } catch {
      continue;
    }

    const extracted = lower.endsWith(".txt")
      ? contentStr.trim()
      : extractTextFromHtml(contentStr).text;

    if (extracted.length > 0) {
      textChunks.push(extracted);
    }
  }

  return textChunks.join("\n\n").trim();
}

function extractReadableTextRuns(
  buffer: Uint8Array,
  filterPdfTokens: boolean
): string {
  const decoded = new TextDecoder("latin1").decode(buffer);
  const runs = decoded.match(/[A-Za-z0-9][A-Za-z0-9 ,.;:!?'"()\-/\u2013\u2014]{11,}/g) ?? [];

  const pdfNoiseRe =
    /^(?:endobj|endstream|stream|xref|trailer|startxref|obj|\/[A-Za-z0-9]+|\d+\s+\d+\s+(?:obj|R|f|n))$/;

  const cleanedRuns: string[] = [];
  for (const run of runs) {
    const trimmed = run.replace(/\s+/g, " ").trim();
    if (trimmed.length < 12) continue;
    if (filterPdfTokens && (pdfNoiseRe.test(trimmed) || trimmed.includes("/FlateDecode") || trimmed.includes("/FontDescriptor"))) {
      continue;
    }
    // Require meaningful alphabetic ratio to avoid random binary/hex strings
    const letterCount = (trimmed.match(/[A-Za-z]/g) ?? []).length;
    const spaceCount = (trimmed.match(/ /g) ?? []).length;
    if (letterCount / trimmed.length < 0.55 || spaceCount < 1) {
      continue;
    }
    cleanedRuns.push(trimmed);
  }

  return cleanedRuns.join("\n\n").trim();
}

export function extractTextFromBuffer(
  buffer: Uint8Array,
  sourceType: BufferSourceType
): string {
  if (sourceType === "txt" || sourceType === "md") {
    const decoded = new TextDecoder("utf-8", { fatal: false })
      .decode(buffer)
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n")
      .trim();

    if (!decoded) {
      throw new Error("Uploaded text file is empty.");
    }
    return decoded;
  }

  let extracted = "";
  if (sourceType === "epub") {
    extracted = extractEpubZipText(buffer);
    if (countReadableChars(extracted) < MIN_BINARY_READABLE_CHARS) {
      extracted = extractReadableTextRuns(buffer, false);
    }
  } else {
    extracted = extractPdfText(buffer);
  }

  if (countReadableChars(extracted) < MIN_BINARY_READABLE_CHARS) {
    throw new Error(
      `Unable to extract readable text from this ${sourceType.toUpperCase()} file (fewer than ${MIN_BINARY_READABLE_CHARS} readable characters found). Scanned or heavily encoded files are not yet supported.`
    );
  }

  return extracted;
}
