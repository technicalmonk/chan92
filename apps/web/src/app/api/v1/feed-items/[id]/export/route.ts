import { NextResponse } from "next/server";
import { and, channels, eq, feedItems, getDb } from "@channel92/db";
import type { FeedItemPayload } from "@channel92/shared";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";

const UuidSchema = z.string().uuid();
const ExportFormatSchema = z.enum(["md", "html", "json"]);

interface ExportMeta {
  id: string;
  channelName: string;
  channelNumber: number;
  archetype: string;
  angleTag: string;
  modelUsed: string;
  createdAt: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function paragraphsToHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${escapeHtml(block).replaceAll("\n", "<br />")}</p>`)
    .join("\n");
}

function getTitleForExport(payload: FeedItemPayload): string {
  switch (payload.format) {
    case "reddit":
      return payload.title;
    case "chan":
      return `${payload.board} — ${payload.subject}`;
    case "tweet":
      return `${payload.topicTag} (${payload.mainThread[0]?.handle ?? "thread"})`;
    case "blog":
      return payload.title;
  }
}

function renderMarkdown(payload: FeedItemPayload, meta: ExportMeta): string {
  const header = [
    `> **Channel92** · CH ${String(meta.channelNumber).padStart(2, "0")} — ${meta.channelName}`,
    `> Format: \`${payload.format}\` · Archetype: ${meta.archetype} · Angle: ${meta.angleTag}`,
    `> Created: ${meta.createdAt}`,
    ``,
    `---`,
    ``,
  ].join("\n");

  switch (payload.format) {
    case "reddit": {
      const flair = payload.flair ? ` [${payload.flair}]` : "";
      const ratioPct = Math.round(payload.upvoteRatio * 100);
      const commentsMd = payload.comments
        .map((c) => {
          const cFlair = c.flair ? ` · *${c.flair}*` : "";
          const repliesMd = c.replies
            .map((r) => {
              const rFlair = r.flair ? ` · *${r.flair}*` : "";
              return [
                `  - **u/${r.author}**${rFlair} (${r.upvotes} pts · ${r.postedAgo} · \`${r.stance}\`)`,
                `    ${r.body.replaceAll("\n", "\n    ")}`,
              ].join("\n");
            })
            .join("\n");
          return [
            `- **u/${c.author}**${cFlair} (${c.upvotes} pts · ${c.postedAgo} · \`${c.stance}\`)`,
            `  ${c.body.replaceAll("\n", "\n  ")}`,
            repliesMd,
          ]
            .filter(Boolean)
            .join("\n");
        })
        .join("\n\n");

      return [
        header,
        `# ${payload.title}`,
        ``,
        `**${payload.subreddit}**${flair} · Posted by **u/${payload.author}** · ${payload.postedAgo} · ▲ ${payload.upvotes} (${ratioPct}% upvoted)`,
        ``,
        payload.body,
        ``,
        `## Comments (${payload.comments.length})`,
        ``,
        commentsMd || "_No comments yet._",
        ``,
      ].join("\n");
    }

    case "chan": {
      const opGreen = payload.op.greentext
        .map((line) => (line.startsWith(">") ? line : `>${line}`))
        .join("\n");
      const repliesMd = payload.replies
        .map((r) => {
          const quotes = r.quotes.map((q) => `>>${q}`).join(" ");
          const green = r.greentext
            .map((line) => (line.startsWith(">") ? line : `>${line}`))
            .join("\n");
          return [
            `### ${r.author} · ${r.timestamp} · No.${r.postNo} · \`${r.stance}\``,
            quotes ? `${quotes}` : "",
            green,
            r.body,
          ]
            .filter(Boolean)
            .join("\n\n");
        })
        .join("\n\n---\n\n");

      return [
        header,
        `# ${payload.board} — ${payload.subject}`,
        ``,
        `**${payload.op.author}** · ${payload.op.timestamp} · No.${payload.op.postNo}`,
        ``,
        opGreen ? `${opGreen}\n` : "",
        payload.op.body,
        ``,
        `## Replies (${payload.replies.length})`,
        ``,
        repliesMd || "_No replies yet._",
        ``,
      ].join("\n");
    }

    case "tweet": {
      const threadMd = payload.mainThread
        .map((t, idx) => {
          const tags = t.hashtags.length > 0 ? `\n\n${t.hashtags.join(" ")}` : "";
          return [
            `### ${idx + 1}/${payload.mainThread.length} — ${t.displayName} (${t.handle}) · ${t.postedAgo}`,
            ``,
            t.body + tags,
            ``,
            `♡ ${t.likes} · ↻ ${t.reposts} · 💬 ${t.repliesCount}`,
          ].join("\n");
        })
        .join("\n\n");

      const repliesMd = payload.replies
        .map((r) => {
          const badge = r.isQuoteTweet ? "[Quote Tweet]" : "[Reply]";
          return [
            `- **${badge} ${r.displayName}** (${r.handle}) · ${r.postedAgo} · \`${r.stance}\``,
            `  ${r.body.replaceAll("\n", "\n  ")}`,
            `  ♡ ${r.likes} · ↻ ${r.reposts}`,
          ].join("\n");
        })
        .join("\n\n");

      return [
        header,
        `# ${payload.topicTag}`,
        ``,
        threadMd,
        ``,
        `## Replies & Quote Tweets (${payload.replies.length})`,
        ``,
        repliesMd || "_No replies yet._",
        ``,
      ].join("\n");
    }

    case "blog": {
      const sectionsMd = payload.sections
        .map((s) => `## ${s.heading}\n\n${s.body}`)
        .join("\n\n");
      const commentsMd = payload.comments
        .map(
          (c) =>
            `- **${c.author}** · ${c.postedAgo} · ♡ ${c.likes} · \`${c.stance}\`\n  ${c.body.replaceAll("\n", "\n  ")}`
        )
        .join("\n\n");

      return [
        header,
        `*${payload.publication}*`,
        ``,
        `# ${payload.title}`,
        ``,
        `*${payload.subtitle}*`,
        ``,
        `By **${payload.authorName}** · ${payload.readTimeMin} min read · ${payload.publishedAgo}`,
        `> ${payload.authorBio}`,
        ``,
        `> **"${payload.pullQuote}"**`,
        ``,
        sectionsMd,
        ``,
        `---`,
        ``,
        `## Reader Comments (${payload.comments.length})`,
        ``,
        commentsMd || "_No comments yet._",
        ``,
      ].join("\n");
    }
  }
}

function renderHtmlBody(payload: FeedItemPayload): string {
  switch (payload.format) {
    case "reddit": {
      const ratioPct = Math.round(payload.upvoteRatio * 100);
      const commentsHtml = payload.comments
        .map((c) => {
          const repliesHtml =
            c.replies.length > 0
              ? `<div class="nested">${c.replies
                  .map(
                    (r) => `
                  <article class="comment reply">
                    <div class="meta">
                      <strong>u/${escapeHtml(r.author)}</strong>
                      ${r.flair ? `<span class="pill">${escapeHtml(r.flair)}</span>` : ""}
                      <span>▲ ${r.upvotes}</span>
                      <span>${escapeHtml(r.postedAgo)}</span>
                      <span class="stance">${escapeHtml(r.stance)}</span>
                    </div>
                    <div class="body">${paragraphsToHtml(r.body)}</div>
                  </article>`
                  )
                  .join("")}</div>`
              : "";

          return `
            <article class="comment">
              <div class="meta">
                <strong>u/${escapeHtml(c.author)}</strong>
                ${c.flair ? `<span class="pill">${escapeHtml(c.flair)}</span>` : ""}
                <span>▲ ${c.upvotes}</span>
                <span>${escapeHtml(c.postedAgo)}</span>
                <span class="stance">${escapeHtml(c.stance)}</span>
              </div>
              <div class="body">${paragraphsToHtml(c.body)}</div>
              ${repliesHtml}
            </article>`;
        })
        .join("");

      return `
        <section class="card reddit">
          <div class="meta">
            <span class="accent">${escapeHtml(payload.subreddit)}</span>
            ${payload.flair ? `<span class="pill">${escapeHtml(payload.flair)}</span>` : ""}
            <span>Posted by u/${escapeHtml(payload.author)}</span>
            <span>${escapeHtml(payload.postedAgo)}</span>
            <span>▲ ${payload.upvotes} (${ratioPct}% upvoted)</span>
          </div>
          <h1>${escapeHtml(payload.title)}</h1>
          <div class="body">${paragraphsToHtml(payload.body)}</div>
        </section>
        <section class="section">
          <h2>Comments (${payload.comments.length})</h2>
          ${commentsHtml}
        </section>`;
    }

    case "chan": {
      const opGreen =
        payload.op.greentext.length > 0
          ? `<div class="greentext">${payload.op.greentext
              .map((g) => `<div>${escapeHtml(g.startsWith(">") ? g : `>${g}`)}</div>`)
              .join("")}</div>`
          : "";

      const repliesHtml = payload.replies
        .map((r) => {
          const quotes =
            r.quotes.length > 0
              ? `<div class="quotes">${r.quotes
                  .map((q) => `<span class="quote-ref">&gt;&gt;${q}</span>`)
                  .join(" ")}</div>`
              : "";
          const green =
            r.greentext.length > 0
              ? `<div class="greentext">${r.greentext
                  .map((g) => `<div>${escapeHtml(g.startsWith(">") ? g : `>${g}`)}</div>`)
                  .join("")}</div>`
              : "";
          return `
            <article class="comment chan-post">
              <div class="meta">
                <strong class="chan-author">${escapeHtml(r.author)}</strong>
                <span>${escapeHtml(r.timestamp)}</span>
                <span class="mono">No.${r.postNo}</span>
                <span class="stance">${escapeHtml(r.stance)}</span>
              </div>
              ${quotes}
              ${green}
              <div class="body">${paragraphsToHtml(r.body)}</div>
            </article>`;
        })
        .join("");

      return `
        <section class="card chan">
          <div class="meta">
            <span class="accent mono">${escapeHtml(payload.board)}</span>
            <strong class="chan-author">${escapeHtml(payload.op.author)}</strong>
            <span>${escapeHtml(payload.op.timestamp)}</span>
            <span class="mono">No.${payload.op.postNo}</span>
          </div>
          <h1>${escapeHtml(payload.subject)}</h1>
          ${opGreen}
          <div class="body">${paragraphsToHtml(payload.op.body)}</div>
        </section>
        <section class="section">
          <h2>Replies (${payload.replies.length})</h2>
          ${repliesHtml}
        </section>`;
    }

    case "tweet": {
      const mainHtml = payload.mainThread
        .map(
          (t, idx) => `
          <article class="card tweet">
            <div class="meta">
              <strong>${escapeHtml(t.displayName)}</strong>
              <span class="muted">${escapeHtml(t.handle)}</span>
              <span>· ${escapeHtml(t.postedAgo)}</span>
              <span class="pill">${idx + 1}/${payload.mainThread.length}</span>
            </div>
            <div class="body">${paragraphsToHtml(t.body)}</div>
            ${
              t.hashtags.length > 0
                ? `<div class="tags">${t.hashtags
                    .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
                    .join(" ")}</div>`
                : ""
            }
            <div class="stats">♡ ${t.likes} · ↻ ${t.reposts} · 💬 ${t.repliesCount}</div>
          </article>`
        )
        .join("");

      const repliesHtml = payload.replies
        .map(
          (r) => `
          <article class="comment ${r.isQuoteTweet ? "quote-tweet" : ""}">
            <div class="meta">
              <span class="pill">${r.isQuoteTweet ? "Quote Tweet" : "Reply"}</span>
              <strong>${escapeHtml(r.displayName)}</strong>
              <span class="muted">${escapeHtml(r.handle)}</span>
              <span>· ${escapeHtml(r.postedAgo)}</span>
              <span class="stance">${escapeHtml(r.stance)}</span>
            </div>
            <div class="body">${paragraphsToHtml(r.body)}</div>
            <div class="stats">♡ ${r.likes} · ↻ ${r.reposts}</div>
          </article>`
        )
        .join("");

      return `
        <div class="topic-banner">${escapeHtml(payload.topicTag)}</div>
        ${mainHtml}
        <section class="section">
          <h2>Replies &amp; Quote Tweets (${payload.replies.length})</h2>
          ${repliesHtml}
        </section>`;
    }

    case "blog": {
      const sectionsHtml = payload.sections
        .map(
          (s) => `
          <section class="essay-section">
            <h2>${escapeHtml(s.heading)}</h2>
            <div class="body">${paragraphsToHtml(s.body)}</div>
          </section>`
        )
        .join("");

      const commentsHtml = payload.comments
        .map(
          (c) => `
          <article class="comment">
            <div class="meta">
              <strong>${escapeHtml(c.author)}</strong>
              <span>${escapeHtml(c.postedAgo)}</span>
              <span>♡ ${c.likes}</span>
              <span class="stance">${escapeHtml(c.stance)}</span>
            </div>
            <div class="body">${paragraphsToHtml(c.body)}</div>
          </article>`
        )
        .join("");

      return `
        <article class="card blog">
          <div class="meta">
            <span class="accent">${escapeHtml(payload.publication)}</span>
            <span>${payload.readTimeMin} min read</span>
            <span>${escapeHtml(payload.publishedAgo)}</span>
          </div>
          <h1 class="serif">${escapeHtml(payload.title)}</h1>
          <p class="subtitle">${escapeHtml(payload.subtitle)}</p>
          <div class="author-box">
            <strong>${escapeHtml(payload.authorName)}</strong>
            <div class="muted">${escapeHtml(payload.authorBio)}</div>
          </div>
          <blockquote class="pull-quote">“${escapeHtml(payload.pullQuote)}”</blockquote>
          ${sectionsHtml}
        </article>
        <section class="section">
          <h2>Reader Comments (${payload.comments.length})</h2>
          ${commentsHtml}
        </section>`;
    }
  }
}

function renderHtmlDocument(payload: FeedItemPayload, meta: ExportMeta): string {
  const title = getTitleForExport(payload);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} — Channel92</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #0b0d12;
      --surface: #131722;
      --surface-2: #191f2e;
      --border: #262e42;
      --text: #e8ecf4;
      --muted: #93a0b8;
      --accent: #7c9cff;
      --green: #90be6d;
      --quote: #ff8a65;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 16px 64px;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      line-height: 1.62;
    }
    .container { max-width: 780px; margin: 0 auto; }
    .topbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px;
      padding: 12px 16px;
      margin-bottom: 20px;
      border: 1px solid var(--border);
      border-radius: 12px;
      background: var(--surface);
      font-size: 13px;
      color: var(--muted);
    }
    .topbar strong { color: var(--text); }
    .card {
      padding: 24px;
      border: 1px solid var(--border);
      border-radius: 14px;
      background: var(--surface);
      margin-bottom: 18px;
    }
    h1 { margin: 10px 0 14px; font-size: 1.65rem; line-height: 1.25; }
    h2 { margin: 24px 0 12px; font-size: 1.1rem; color: var(--text); }
    .serif { font-family: Georgia, "Times New Roman", serif; font-size: 1.9rem; }
    .subtitle { margin: 0 0 16px; font-size: 1.08rem; color: var(--muted); }
    .meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--muted);
    }
    .accent { color: var(--accent); font-weight: 600; }
    .muted { color: var(--muted); }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      font-size: 11px;
      color: var(--text);
    }
    .stance {
      margin-left: auto;
      padding: 2px 8px;
      border-radius: 6px;
      background: rgba(124, 156, 255, 0.12);
      color: #b5c7ff;
      font-size: 11px;
      font-weight: 500;
    }
    .body p { margin: 10px 0; }
    .section { margin-top: 24px; }
    .comment {
      padding: 16px 18px;
      margin-bottom: 12px;
      border: 1px solid var(--border);
      border-radius: 12px;
      background: var(--surface);
    }
    .nested {
      margin-top: 12px;
      padding-left: 16px;
      border-left: 2px solid var(--border);
    }
    .comment.reply {
      background: var(--surface-2);
      margin-bottom: 10px;
    }
    .comment.quote-tweet {
      border-left: 3px solid var(--accent);
    }
    .greentext {
      margin: 10px 0;
      color: var(--green);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.94rem;
    }
    .quotes { margin: 8px 0 4px; }
    .quote-ref {
      color: var(--quote);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.88rem;
      margin-right: 6px;
    }
    .chan-author { color: #7cd992; }
    .topic-banner {
      display: inline-block;
      margin-bottom: 12px;
      padding: 4px 12px;
      border-radius: 999px;
      background: rgba(124, 156, 255, 0.14);
      color: var(--accent);
      font-size: 13px;
      font-weight: 600;
    }
    .tags { margin-top: 8px; display: flex; flex-wrap: wrap; gap: 6px; }
    .tag { color: var(--accent); font-size: 13px; }
    .stats { margin-top: 10px; font-size: 12px; color: var(--muted); }
    .author-box {
      padding: 12px 14px;
      margin: 14px 0 18px;
      border-radius: 10px;
      background: var(--surface-2);
      font-size: 13px;
    }
    .pull-quote {
      margin: 20px 0;
      padding: 14px 18px;
      border-left: 3px solid var(--accent);
      background: var(--surface-2);
      font-family: Georgia, "Times New Roman", serif;
      font-size: 1.15rem;
      font-style: italic;
      color: var(--text);
    }
    .essay-section { margin-top: 18px; }
    footer {
      margin-top: 32px;
      padding-top: 14px;
      border-top: 1px solid var(--border);
      font-size: 12px;
      color: var(--muted);
    }
  </style>
</head>
<body>
  <main class="container">
    <header class="topbar">
      <div><strong>Channel92</strong> · CH ${String(meta.channelNumber).padStart(2, "0")} ${escapeHtml(meta.channelName)}</div>
      <div>${escapeHtml(meta.archetype)} · ${escapeHtml(meta.angleTag)}</div>
    </header>
    ${renderHtmlBody(payload)}
    <footer>
      Exported from Channel92 · Item ${escapeHtml(meta.id)} · Format: ${escapeHtml(payload.format)} · Created ${escapeHtml(meta.createdAt)}
    </footer>
  </main>
</body>
</html>
`;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Feed item not found" }, { status: 404 });
  }

  const url = new URL(request.url);
  const rawFormat = url.searchParams.get("format") ?? "md";
  const parsedFormat = ExportFormatSchema.safeParse(rawFormat);
  if (!parsedFormat.success) {
    return NextResponse.json(
      { error: "Invalid export format. Expected one of: md, html, json" },
      { status: 400 }
    );
  }
  const exportFormat = parsedFormat.data;

  const db = getDb();
  const [row] = await db
    .select({
      feedItem: feedItems,
      channel: channels,
    })
    .from(feedItems)
    .innerJoin(channels, eq(feedItems.channelId, channels.id))
    .where(and(eq(feedItems.id, id), eq(channels.userId, user.id)))
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "Feed item not found" }, { status: 404 });
  }

  const meta: ExportMeta = {
    id: row.feedItem.id,
    channelName: row.channel.name,
    channelNumber: row.channel.channelNumber,
    archetype: row.feedItem.archetype,
    angleTag: row.feedItem.angleTag,
    modelUsed: row.feedItem.modelUsed,
    createdAt: row.feedItem.createdAt.toISOString(),
  };

  const shortId = row.feedItem.id.slice(0, 8);
  const filename = `channel92-${row.feedItem.format}-${shortId}.${exportFormat}`;

  metric("channel92.export.count", 1, {
    export_format: exportFormat,
    content_format: row.feedItem.format,
  });

  if (exportFormat === "json") {
    const jsonBody = JSON.stringify(
      {
        ...meta,
        format: row.feedItem.format,
        payload: row.feedItem.payload,
      },
      null,
      2
    );
    return new Response(jsonBody, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (exportFormat === "html") {
    const htmlBody = renderHtmlDocument(row.feedItem.payload, meta);
    return new Response(htmlBody, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  const mdBody = renderMarkdown(row.feedItem.payload, meta);
  return new Response(mdBody, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
