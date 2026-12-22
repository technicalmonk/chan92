"use client";

import React, { useState } from "react";
import {
  ArrowBigUp,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Download,
  Heart,
  MessageCircle,
  MessageSquarePlus,
  Repeat2,
  Shuffle,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import {
  ALL_CONTENT_FORMATS,
  type ContentFormat,
  type FeedItem,
} from "@channel92/shared";
import { formatTheme } from "@channel92/ui-tokens";

interface FeedCardProps {
  item: FeedItem;
  onBookmark: (id: string) => void;
  onFeedback: (id: string, signal: "more_like_this" | "less_like_this") => void;
  onExpand?: (id: string) => Promise<void>;
  onRemix?: (id: string, targetFormat: ContentFormat) => Promise<void>;
  exportUrl?: string;
}

const FORMAT_CSS_VAR: Record<ContentFormat, string> = {
  reddit: "var(--fmt-reddit)",
  chan: "var(--fmt-chan)",
  tweet: "var(--fmt-tweet)",
  blog: "var(--fmt-blog)",
};

export function FeedCard({
  item,
  onBookmark,
  onFeedback,
  onExpand,
  onRemix,
  exportUrl,
}: FeedCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState<string | null>(null);
  const [expanding, setExpanding] = useState(false);
  const [remixOpen, setRemixOpen] = useState(false);
  const [remixing, setRemixing] = useState(false);
  const { payload } = item;

  const triggerFeedback = (signal: "more_like_this" | "less_like_this") => {
    setFeedbackSent(signal);
    onFeedback(item.id, signal);
  };

  const handleExpandReplies = async () => {
    if (!onExpand || expanding) return;
    setExpanding(true);
    setExpanded(true);
    try {
      await onExpand(item.id);
    } finally {
      setExpanding(false);
    }
  };

  const handleRemix = async (target: ContentFormat) => {
    if (!onRemix || remixing) return;
    setRemixing(true);
    setRemixOpen(false);
    try {
      await onRemix(item.id, target);
    } finally {
      setRemixing(false);
    }
  };

  return (
    <article className="border-b border-[var(--rule)] py-7 first:pt-2">
      {/* REDDIT — Authentic forum tree, zero nested boxes */}
      {payload.format === "reddit" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-muted)]">
            <span className="font-semibold text-[var(--fmt-reddit)]">
              {payload.subreddit}
            </span>
            <span aria-hidden="true">·</span>
            <span>u/{payload.author}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-data">{payload.postedAgo}</span>
            {payload.flair && (
              <>
                <span aria-hidden="true">·</span>
                <span className="italic text-[var(--ink-secondary)]">
                  {payload.flair}
                </span>
              </>
            )}
            <span className="ml-auto inline-flex items-center gap-1 font-mono-data text-[var(--ink-secondary)]">
              <ArrowBigUp
                className="h-4 w-4 text-[var(--fmt-reddit)]"
                strokeWidth={1.75}
              />
              {payload.upvotes.toLocaleString()}
              <span className="text-[var(--ink-muted)]">
                ({Math.round(payload.upvoteRatio * 100)}%)
              </span>
            </span>
          </div>

          <h3 className="max-w-[65ch] text-xl font-semibold leading-snug tracking-[-0.01em] text-[var(--ink)]">
            {payload.title}
          </h3>

          <p className="max-w-[68ch] whitespace-pre-line text-[15px] leading-[1.65] text-[var(--ink-secondary)]">
            {payload.body}
          </p>

          {/* Hairline-threaded comments (never cards inside cards) */}
          <div className="space-y-4 pt-2">
            {payload.comments
              .slice(0, expanded ? payload.comments.length : 2)
              .map((c) => (
                <div
                  key={c.id}
                  className="border-l border-[var(--rule-strong)] pl-4"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--ink-muted)]">
                    <span className="font-semibold text-[var(--ink)]">
                      u/{c.author}
                    </span>
                    <span className="text-[var(--ink-muted)]">· {c.stance}</span>
                    <span className="font-mono-data">{c.postedAgo}</span>
                    <span className="ml-auto inline-flex items-center gap-0.5 font-mono-data">
                      <ArrowBigUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {c.upvotes}
                    </span>
                  </div>
                  <p className="mt-1 max-w-[65ch] text-sm leading-[1.6] text-[var(--ink-secondary)]">
                    {c.body}
                  </p>
                  {expanded && c.replies.length > 0 && (
                    <div className="mt-3 space-y-3 border-l border-[var(--rule)] pl-4">
                      {c.replies.map((r) => (
                        <div key={r.id}>
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--ink-muted)]">
                            <span className="font-semibold text-[var(--ink)]">
                              u/{r.author}
                            </span>
                            <span>· {r.stance}</span>
                            <span className="ml-auto inline-flex items-center gap-0.5 font-mono-data">
                              <ArrowBigUp className="h-3 w-3" strokeWidth={1.75} />
                              {r.upvotes}
                            </span>
                          </div>
                          <p className="mt-1 max-w-[62ch] text-sm leading-[1.58] text-[var(--ink-secondary)]">
                            {r.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* 4CHAN — Archival flat board register */}
      {payload.format === "chan" && (
        <div className="space-y-3 bg-[var(--fmt-chan-bg)] p-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-data text-xs text-[var(--ink-muted)]">
            <span className="font-semibold text-[var(--fmt-chan)]">
              {payload.board}
            </span>
            <span className="font-medium text-[var(--ink)]">
              {payload.op.author}
            </span>
            <span>{payload.op.timestamp}</span>
            <span>No.{payload.op.postNo}</span>
          </div>

          <h3 className="max-w-[65ch] text-lg font-semibold leading-snug text-[var(--ink)]">
            {payload.subject}
          </h3>

          {payload.op.greentext.length > 0 && (
            <div className="space-y-0.5 font-mono-data text-[13px] leading-relaxed text-[var(--fmt-chan)]">
              {payload.op.greentext.map((line, i) => (
                <p key={i}>{line.startsWith(">") ? line : `>${line}`}</p>
              ))}
            </div>
          )}

          <p className="max-w-[68ch] text-[15px] leading-[1.6] text-[var(--ink-secondary)]">
            {payload.op.body}
          </p>

          <div className="divide-y divide-[var(--rule)] border-t border-[var(--rule)] pt-1">
            {payload.replies
              .slice(0, expanded ? payload.replies.length : 3)
              .map((r) => (
                <div key={r.postNo} className="py-3 first:pt-2.5 last:pb-0">
                  <div className="flex flex-wrap items-center gap-x-2 font-mono-data text-[11px] text-[var(--ink-muted)]">
                    <span className="font-semibold text-[var(--fmt-chan)]">
                      {r.author}
                    </span>
                    <span>{r.timestamp}</span>
                    <span>No.{r.postNo}</span>
                    <span className="ml-auto font-sans text-[11px] italic text-[var(--ink-muted)]">
                      {r.stance}
                    </span>
                  </div>
                  {r.quotes.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1.5 font-mono-data text-xs font-medium text-[var(--accent)]">
                      {r.quotes.map((q) => (
                        <span key={q}>&gt;&gt;{q}</span>
                      ))}
                    </div>
                  )}
                  {r.greentext.map((g, idx) => (
                    <p
                      key={idx}
                      className="mt-0.5 font-mono-data text-xs text-[var(--fmt-chan)]"
                    >
                      {g.startsWith(">") ? g : `>${g}`}
                    </p>
                  ))}
                  <p className="mt-1 max-w-[65ch] text-sm leading-[1.58] text-[var(--ink)]">
                    {r.body}
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* X / MICROBLOG — Vertical thread spine & crisp replies */}
      {payload.format === "tweet" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span className="font-medium text-[var(--fmt-tweet)]">
              #{payload.topicTag}
            </span>
            <span className="font-mono-data text-[11px]">
              {item.archetype}
            </span>
          </div>

          <div>
            {payload.mainThread.map((t, idx) => {
              const hasNext = idx < payload.mainThread.length - 1;
              return (
                <div key={t.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] font-serif-display text-sm font-semibold text-[var(--ink)]">
                      {t.displayName.charAt(0).toUpperCase()}
                    </div>
                    {hasNext && (
                      <div className="my-1.5 w-px flex-1 bg-[var(--rule-strong)]" />
                    )}
                  </div>
                  <div className={`min-w-0 flex-1 ${hasNext ? "pb-5" : "pb-1"}`}>
                    <div className="flex flex-wrap items-center gap-x-1.5 text-xs">
                      <span className="font-semibold text-[var(--ink)]">
                        {t.displayName}
                      </span>
                      <span className="text-[var(--ink-muted)]">@{t.handle}</span>
                      <span className="text-[var(--ink-muted)]">·</span>
                      <span className="font-mono-data text-[var(--ink-muted)]">
                        {t.postedAgo}
                      </span>
                      {payload.mainThread.length > 1 && (
                        <span className="ml-auto font-mono-data text-[11px] text-[var(--ink-muted)]">
                          {idx + 1}/{payload.mainThread.length}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 max-w-[62ch] text-[15px] leading-[1.6] text-[var(--ink)]">
                      {t.body}
                    </p>
                    <div className="mt-2.5 flex items-center gap-5 font-mono-data text-xs text-[var(--ink-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {t.repliesCount.toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Repeat2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {t.reposts.toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {t.likes.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-3 border-l border-[var(--rule)] pl-4">
            {payload.replies
              .slice(0, expanded ? payload.replies.length : 2)
              .map((r) => (
                <div key={r.id}>
                  <div className="flex flex-wrap items-center gap-x-1.5 text-xs">
                    {r.isQuoteTweet && (
                      <span className="font-mono-data text-[10px] font-semibold uppercase tracking-wider text-[var(--fmt-tweet)]">
                        QT
                      </span>
                    )}
                    <span className="font-semibold text-[var(--ink)]">
                      {r.displayName}
                    </span>
                    <span className="text-[var(--ink-muted)]">@{r.handle}</span>
                    <span className="ml-auto text-[11px] italic text-[var(--ink-muted)]">
                      {r.stance}
                    </span>
                  </div>
                  <p className="mt-1 max-w-[62ch] text-sm leading-[1.58] text-[var(--ink-secondary)]">
                    {r.body}
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* BLOG / ESSAY — Magazine serif typography */}
      {payload.format === "blog" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--ink-muted)]">
            <span className="font-semibold text-[var(--fmt-blog)]">
              {payload.publication}
            </span>
            <span aria-hidden="true">·</span>
            <span>{payload.authorName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-data">{payload.readTimeMin} min read</span>
            <span className="ml-auto font-mono-data">{payload.publishedAgo}</span>
          </div>

          <h3 className="font-serif-display max-w-[26ch] text-2xl font-medium leading-[1.18] tracking-[-0.015em] text-[var(--ink)] sm:text-[28px]">
            {payload.title}
          </h3>

          <p className="font-serif-display max-w-[60ch] text-base italic leading-relaxed text-[var(--ink-secondary)]">
            {payload.subtitle}
          </p>

          <blockquote className="max-w-[58ch] border-l-2 border-[var(--accent)] pl-4 font-serif-display text-base italic leading-relaxed text-[var(--ink)]">
            &ldquo;{payload.pullQuote}&rdquo;
          </blockquote>

          {expanded && (
            <div className="space-y-6 pt-2">
              {payload.sections.map((sec, idx) => (
                <section key={idx} className="space-y-2">
                  <h4 className="font-serif-display text-lg font-medium text-[var(--ink)]">
                    {sec.heading}
                  </h4>
                  <p className="max-w-[68ch] whitespace-pre-line text-[15px] leading-[1.72] text-[var(--ink-secondary)]">
                    {sec.body}
                  </p>
                </section>
              ))}

              <p className="max-w-[65ch] border-t border-[var(--rule)] pt-4 text-xs leading-relaxed text-[var(--ink-muted)]">
                <strong className="font-semibold text-[var(--ink)]">
                  {payload.authorName}
                </strong>{" "}
                — {payload.authorBio}
              </p>

              <div className="space-y-3 border-t border-[var(--rule)] pt-4">
                <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Reader responses ({payload.comments.length})
                </p>
                <div className="space-y-3.5 border-l border-[var(--rule-strong)] pl-4">
                  {payload.comments.map((c) => (
                    <div key={c.id}>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--ink-muted)]">
                        <span className="font-semibold text-[var(--ink)]">
                          {c.author}
                        </span>
                        <span>· {c.stance}</span>
                        <span className="ml-auto font-mono-data">
                          {c.postedAgo}
                        </span>
                      </div>
                      <p className="mt-1 max-w-[64ch] text-sm leading-[1.6] text-[var(--ink-secondary)]">
                        {c.body}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quiet, flat editorial action bar */}
      <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                Collapse
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                Read full thread
              </>
            )}
          </button>

          {onExpand && (
            <button
              type="button"
              onClick={() => void handleExpandReplies()}
              disabled={expanding}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] disabled:opacity-50"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
              {expanding
                ? "Writing..."
                : item.format === "chan"
                  ? "Bump thread"
                  : "More replies"}
            </button>
          )}

          {onRemix && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setRemixOpen((v) => !v)}
                disabled={remixing}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] disabled:opacity-50"
              >
                <Shuffle className="h-3.5 w-3.5" strokeWidth={1.75} />
                {remixing ? "Remixing..." : "Remix"}
              </button>
              {remixOpen && (
                <div className="absolute left-0 bottom-9 z-20 flex gap-1 rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] p-1 shadow-md">
                  {ALL_CONTENT_FORMATS.filter((f) => f !== item.format).map(
                    (target) => (
                      <button
                        key={target}
                        type="button"
                        onClick={() => void handleRemix(target)}
                        className="rounded px-2.5 py-1 text-xs font-semibold transition hover:bg-[var(--surface-subtle)]"
                        style={{ color: FORMAT_CSS_VAR[target] }}
                      >
                        {formatTheme[target].label}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {exportUrl && (
            <a
              href={exportUrl}
              download
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium text-[var(--ink-secondary)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              title="Download as Markdown"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              Export
            </a>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => triggerFeedback("more_like_this")}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 transition hover:bg-[var(--surface-subtle)] ${
              feedbackSent === "more_like_this"
                ? "font-semibold text-[var(--ink)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
            title="Show more angles like this"
          >
            <ThumbsUp className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">More</span>
          </button>
          <button
            type="button"
            onClick={() => triggerFeedback("less_like_this")}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 transition hover:bg-[var(--surface-subtle)] ${
              feedbackSent === "less_like_this"
                ? "font-semibold text-[var(--danger)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
            title="Show fewer angles like this"
          >
            <ThumbsDown className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">Less</span>
          </button>
          <button
            type="button"
            onClick={() => onBookmark(item.id)}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 transition hover:bg-[var(--surface-subtle)] ${
              item.isBookmarked
                ? "font-semibold text-[var(--accent)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              strokeWidth={1.75}
              fill={item.isBookmarked ? "currentColor" : "none"}
            />
            <span>{item.isBookmarked ? "Saved" : "Save"}</span>
          </button>
        </div>
      </footer>
    </article>
  );
}
