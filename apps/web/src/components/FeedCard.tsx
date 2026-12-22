"use client";

import React, { useState } from "react";
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Download,
  MessageSquarePlus,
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
  const theme = formatTheme[item.format];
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
    <article
      className="rounded-2xl border border-[#252D42] bg-[#111520] p-5 transition hover:border-[#34405E]"
      style={{ borderLeftWidth: 4, borderLeftColor: theme.accent }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase"
            style={{
              color: theme.accent,
              backgroundColor: theme.bgTint,
              borderColor: theme.borderTint,
            }}
          >
            {theme.label}
          </span>
          <span className="text-xs font-medium text-[#A0AAC2]">
            {item.archetype}
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#6E7891]">
          {item.modelUsed.split("/")[1] ?? item.modelUsed}
        </span>
      </div>

      {payload.format === "reddit" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A0AAC2]">
            <span className="font-semibold text-white">{payload.subreddit}</span>
            <span>·</span>
            <span>u/{payload.author}</span>
            <span>·</span>
            <span>{payload.postedAgo}</span>
            {payload.flair && (
              <span className="rounded bg-[#181E2E] px-2 py-0.5 text-[11px] text-[#A0AAC2]">
                {payload.flair}
              </span>
            )}
            <span className="ml-auto font-mono text-[#FF5C35]">
              ▲ {payload.upvotes.toLocaleString()} ({Math.round(payload.upvoteRatio * 100)}%)
            </span>
          </div>
          <h3 className="text-lg font-bold leading-snug text-white">
            {payload.title}
          </h3>
          <p className="whitespace-pre-line text-sm leading-relaxed text-[#D8DFEE]">
            {payload.body}
          </p>

          <div className="space-y-2.5 pt-2">
            {payload.comments
              .slice(0, expanded ? payload.comments.length : 2)
              .map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[#1B2133] bg-[#161B29] p-3.5"
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#D8DFEE]">
                      u/{c.author}
                    </span>
                    <span className="rounded bg-[#222B42] px-1.5 py-0.5 text-[10px] text-[#A0AAC2]">
                      {c.stance}
                    </span>
                    <span className="text-[#6E7891]">{c.postedAgo}</span>
                    <span className="ml-auto font-mono text-[#A0AAC2]">
                      ▲ {c.upvotes}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#E7ECF7]">
                    {c.body}
                  </p>
                  {expanded && c.replies.length > 0 && (
                    <div className="mt-3 space-y-2 border-l-2 border-[#252D42] pl-3.5">
                      {c.replies.map((r) => (
                        <div key={r.id} className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-[#C6D0E6]">
                              u/{r.author}
                            </span>
                            <span className="rounded bg-[#1E2538] px-1.5 py-0.5 text-[10px] text-[#8A95B2]">
                              {r.stance}
                            </span>
                            <span className="ml-auto font-mono text-[#8A95B2]">
                              ▲ {r.upvotes}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-[#D2DAF0]">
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

      {payload.format === "chan" && (
        <div className="space-y-3 font-mono">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A0AAC2]">
            <span className="font-bold text-[#6BC45E]">{payload.board}</span>
            <span>{payload.op.author}</span>
            <span>{payload.op.timestamp}</span>
            <span className="text-[#6E7891]">No.{payload.op.postNo}</span>
          </div>
          <h3 className="font-sans text-lg font-bold text-white">
            {payload.subject}
          </h3>
          {payload.op.greentext.length > 0 && (
            <div className="space-y-0.5 text-xs text-[#78D66B]">
              {payload.op.greentext.map((line, i) => (
                <p key={i}>{line.startsWith(">") ? line : `>${line}`}</p>
              ))}
            </div>
          )}
          <p className="font-sans text-sm leading-relaxed text-[#D8DFEE]">
            {payload.op.body}
          </p>

          <div className="space-y-2 pt-1">
            {payload.replies
              .slice(0, expanded ? payload.replies.length : 3)
              .map((r) => (
                <div
                  key={r.postNo}
                  className="rounded-xl border border-[#1B2133] bg-[#141A24] p-3"
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-[#8A95B2]">
                    <span className="font-semibold text-[#6BC45E]">
                      {r.author}
                    </span>
                    <span>{r.timestamp}</span>
                    <span>No.{r.postNo}</span>
                    <span className="ml-auto rounded bg-[#1E2538] px-1.5 py-0.5 font-sans text-[10px]">
                      {r.stance}
                    </span>
                  </div>
                  {r.quotes.length > 0 && (
                    <div className="mb-1 flex flex-wrap gap-1.5 text-xs text-[#FF7B54]">
                      {r.quotes.map((q) => (
                        <span key={q}>&gt;&gt;{q}</span>
                      ))}
                    </div>
                  )}
                  {r.greentext.map((g, idx) => (
                    <p key={idx} className="text-xs text-[#78D66B]">
                      {g.startsWith(">") ? g : `>${g}`}
                    </p>
                  ))}
                  <p className="mt-1 font-sans text-sm leading-relaxed text-[#E3E9F5]">
                    {r.body}
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}

      {payload.format === "tweet" && (
        <div className="space-y-3">
          <span className="text-xs font-semibold text-[#38BDF8]">
            #{payload.topicTag}
          </span>
          <div className="space-y-3">
            {payload.mainThread.map((t, idx) => (
              <div
                key={t.id}
                className="rounded-xl border border-[#1E263A] bg-[#151B2A] p-3.5"
              >
                <div className="mb-1 flex items-center gap-2 text-xs">
                  <span className="font-bold text-white">{t.displayName}</span>
                  <span className="text-[#8A95B2]">@{t.handle}</span>
                  <span className="text-[#6E7891]">· {t.postedAgo}</span>
                  {payload.mainThread.length > 1 && (
                    <span className="ml-auto font-mono text-[11px] text-[#38BDF8]">
                      {idx + 1}/{payload.mainThread.length}
                    </span>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-[#EEF2FA]">
                  {t.body}
                </p>
                <div className="mt-2 flex gap-4 font-mono text-xs text-[#8A95B2]">
                  <span>♥ {t.likes.toLocaleString()}</span>
                  <span>↻ {t.reposts.toLocaleString()}</span>
                  <span>💬 {t.repliesCount.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            {payload.replies
              .slice(0, expanded ? payload.replies.length : 2)
              .map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-[#1B2133] bg-[#131824] p-3"
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                    {r.isQuoteTweet && (
                      <span className="rounded bg-[#38BDF8]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#38BDF8]">
                        QUOTE
                      </span>
                    )}
                    <span className="font-semibold text-white">
                      {r.displayName}
                    </span>
                    <span className="text-[#8A95B2]">@{r.handle}</span>
                    <span className="ml-auto rounded bg-[#1E2538] px-1.5 py-0.5 text-[10px] text-[#8A95B2]">
                      {r.stance}
                    </span>
                  </div>
                  <p className="text-sm text-[#DCE3F2]">{r.body}</p>
                </div>
              ))}
          </div>
        </div>
      )}

      {payload.format === "blog" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A0AAC2]">
            <span className="font-semibold text-[#F59E0B]">
              {payload.publication}
            </span>
            <span>·</span>
            <span>{payload.authorName}</span>
            <span>·</span>
            <span>{payload.readTimeMin} min read</span>
            <span className="ml-auto text-[#6E7891]">{payload.publishedAgo}</span>
          </div>
          <h3 className="text-xl font-bold leading-snug text-white">
            {payload.title}
          </h3>
          <p className="text-sm text-[#A0AAC2]">{payload.subtitle}</p>
          <blockquote className="border-l-2 border-[#F59E0B] pl-4 text-sm italic text-[#FCD34D]">
            “{payload.pullQuote}”
          </blockquote>

          {expanded && (
            <div className="space-y-4 pt-2">
              {payload.sections.map((sec, idx) => (
                <div key={idx} className="space-y-1.5">
                  <h4 className="text-base font-bold text-white">
                    {sec.heading}
                  </h4>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#D8DFEE]">
                    {sec.body}
                  </p>
                </div>
              ))}
              <p className="rounded-lg bg-[#161B29] p-3 text-xs text-[#8A95B2]">
                <strong className="text-[#D8DFEE]">{payload.authorName}</strong> —{" "}
                {payload.authorBio}
              </p>
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6E7891]">
                  Reader Comments
                </p>
                {payload.comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[#1B2133] bg-[#161B29] p-3"
                  >
                    <div className="mb-1 flex items-center gap-2 text-xs">
                      <span className="font-semibold text-white">{c.author}</span>
                      <span className="rounded bg-[#222B42] px-1.5 py-0.5 text-[10px] text-[#A0AAC2]">
                        {c.stance}
                      </span>
                      <span className="ml-auto text-[#6E7891]">{c.postedAgo}</span>
                    </div>
                    <p className="text-sm text-[#DCE3F2]">{c.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#1B2133] pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#181E2E] px-3 py-1.5 text-xs font-semibold text-[#D8DFEE] transition hover:bg-[#222B42]"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" /> Collapse
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" /> Open Full Thread
              </>
            )}
          </button>

          {onExpand && (
            <button
              type="button"
              onClick={() => void handleExpandReplies()}
              disabled={expanding}
              className="inline-flex items-center gap-1 rounded-lg bg-[#181E2E] px-2.5 py-1.5 text-xs font-medium text-[#A0AAC2] transition hover:bg-[#222B42] hover:text-white disabled:opacity-50"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              {expanding
                ? "Generating..."
                : item.format === "chan"
                  ? "Bump Thread"
                  : "+ More Replies"}
            </button>
          )}

          {onRemix && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setRemixOpen((v) => !v)}
                disabled={remixing}
                className="inline-flex items-center gap-1 rounded-lg bg-[#181E2E] px-2.5 py-1.5 text-xs font-medium text-[#A0AAC2] transition hover:bg-[#222B42] hover:text-white disabled:opacity-50"
              >
                <Shuffle className="h-3.5 w-3.5" />
                {remixing ? "Remixing..." : "Remix"}
              </button>
              {remixOpen && (
                <div className="absolute left-0 bottom-9 z-20 flex gap-1 rounded-xl border border-[#252D42] bg-[#0D1018] p-1.5 shadow-xl">
                  {ALL_CONTENT_FORMATS.filter((f) => f !== item.format).map(
                    (target) => (
                      <button
                        key={target}
                        type="button"
                        onClick={() => void handleRemix(target)}
                        className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#D8DFEE] hover:bg-[#181E2E]"
                        style={{ color: formatTheme[target].accent }}
                      >
                        → {formatTheme[target].label}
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
              className="inline-flex items-center gap-1 rounded-lg bg-[#181E2E] px-2.5 py-1.5 text-xs font-medium text-[#A0AAC2] transition hover:bg-[#222B42] hover:text-white"
              title="Export Markdown"
            >
              <Download className="h-3.5 w-3.5" /> MD
            </a>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => triggerFeedback("more_like_this")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              feedbackSent === "more_like_this"
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-[#181E2E] text-[#A0AAC2] hover:text-white"
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" /> More
          </button>
          <button
            type="button"
            onClick={() => triggerFeedback("less_like_this")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              feedbackSent === "less_like_this"
                ? "bg-rose-500/20 text-rose-300"
                : "bg-[#181E2E] text-[#A0AAC2] hover:text-white"
            }`}
          >
            <ThumbsDown className="h-3.5 w-3.5" /> Less
          </button>
          <button
            type="button"
            onClick={() => onBookmark(item.id)}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              item.isBookmarked
                ? "bg-amber-500/20 text-amber-300"
                : "bg-[#181E2E] text-[#A0AAC2] hover:text-white"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            {item.isBookmarked ? "Saved" : "Save"}
          </button>
        </div>
      </div>
    </article>
  );
}
