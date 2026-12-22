"use client";

import React, { useMemo, useState } from "react";
import {
  Bookmark,
  Download,
  Heart,
  MessageCircle,
  MessageSquarePlus,
  RefreshCw,
  Repeat2,
  Shuffle,
} from "lucide-react";
import { ALL_CONTENT_FORMATS, type ContentFormat, type TweetPayload } from "@channel92/shared";
import { formatTheme } from "@channel92/ui-tokens";
import type { PlanetViewProps } from "./types";

export function TweetPlanet({
  channel,
  items,
  loading,
  generating,
  onGenerate,
  onBookmark,
  onExpand,
  onRemix,
  getExportUrl,
}: PlanetViewProps) {
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [reposted, setReposted] = useState<Record<string, boolean>>({});
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [expandingId, setExpandingId] = useState<string | null>(null);
  const [remixOpenId, setRemixOpenId] = useState<string | null>(null);

  const tweetItems = useMemo(
    () =>
      items.filter(
        (it): it is typeof it & { payload: TweetPayload } =>
          it.payload.format === "tweet"
      ),
    [items]
  );

  const trendingTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const it of tweetItems) {
      const t = it.payload.topicTag.replace(/^#/, "");
      if (t) counts.set(t, (counts.get(t) ?? 0) + 1);
      for (const post of it.payload.mainThread) {
        for (const h of post.hashtags) {
          const clean = h.replace(/^#/, "");
          if (clean) counts.set(clean, (counts.get(clean) ?? 0) + 1);
        }
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([tag]) => tag);
  }, [tweetItems]);

  const visibleItems = useMemo(() => {
    if (!activeTag) return tweetItems;
    const needle = activeTag.toLowerCase();
    return tweetItems.filter(
      (it) =>
        it.payload.topicTag.toLowerCase().includes(needle) ||
        it.payload.mainThread.some((p) =>
          p.hashtags.some((h) => h.toLowerCase().includes(needle))
        )
    );
  }, [activeTag, tweetItems]);

  const handleExpand = async (id: string) => {
    setExpandingId(id);
    setExpandedIds((prev) => ({ ...prev, [id]: true }));
    try {
      await onExpand(id);
    } finally {
      setExpandingId(null);
    }
  };

  return (
    <div className="planet-tweet min-h-full bg-[var(--p-bg)] text-[var(--p-ink)]">
      {/* Crisp Timeline Top Bar */}
      <div className="sticky top-0 z-10 border-b border-[var(--p-border)] bg-[var(--p-bg)]/90 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-[600px] items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[var(--p-ink)]">
              {channel.name}
            </h1>
            <p className="text-xs text-[var(--p-ink-muted)]">
              Live timeline · {tweetItems.length} threads
            </p>
          </div>
          <button
            type="button"
            onClick={onGenerate}
            disabled={generating}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--p-accent)] px-4 py-1.5 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`}
              strokeWidth={2}
            />
            {generating ? "Streaming..." : "Fresh Posts"}
          </button>
        </div>

        {/* Trending Hashtags in this Universe */}
        {trendingTags.length > 0 && (
          <div className="mx-auto mt-2.5 flex max-w-[600px] flex-wrap items-center gap-1.5">
            {activeTag && (
              <button
                type="button"
                onClick={() => setActiveTag(null)}
                className="rounded-full bg-[var(--p-surface-alt)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--p-ink)]"
              >
                All ×
              </button>
            )}
            {trendingTags.map((tag) => {
              const active = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(active ? null : tag)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                    active
                      ? "bg-[var(--p-accent)] text-white"
                      : "bg-[var(--p-surface-alt)] text-[var(--p-accent)] hover:opacity-80"
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Centered 600px X Timeline */}
      <div className="mx-auto max-w-[600px] border-x border-[var(--p-border)]">
        {loading && tweetItems.length === 0 ? (
          <div className="py-16 text-center text-sm text-[var(--p-ink-muted)]">
            Loading timeline...
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-base font-bold text-[var(--p-ink)]">
              {generating ? "Pulling fresh takes..." : "Timeline is quiet"}
            </p>
            <p className="mt-1 text-xs text-[var(--p-ink-muted)]">
              {generating
                ? "Spinning up hot takes, quote-tweets, and reply chains..."
                : "Generate a wave of threads to populate this universe's timeline."}
            </p>
            {!generating && (
              <button
                type="button"
                onClick={onGenerate}
                className="mt-4 rounded-full bg-[var(--p-accent)] px-4 py-2 text-xs font-bold text-white"
              >
                Populate Timeline
              </button>
            )}
          </div>
        ) : (
          visibleItems.map((item) => {
            const p = item.payload;
            const showAllReplies = Boolean(expandedIds[item.id]);
            const lead = p.mainThread[0];

            return (
              <article
                key={item.id}
                className="border-b border-[var(--p-border)] px-4 py-4"
              >
                {/* Connected Thread Spine */}
                <div>
                  {p.mainThread.map((t, idx) => {
                    const hasNext = idx < p.mainThread.length - 1;
                    const isLiked = Boolean(liked[t.id]);
                    const isReposted = Boolean(reposted[t.id]);

                    return (
                      <div key={t.id} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--p-surface-alt)] text-sm font-bold text-[var(--p-ink)]">
                            {t.displayName.charAt(0).toUpperCase()}
                          </div>
                          {hasNext && (
                            <div className="my-1 w-0.5 flex-1 bg-[var(--p-border)]" />
                          )}
                        </div>

                        <div className={`min-w-0 flex-1 ${hasNext ? "pb-4" : ""}`}>
                          <div className="flex flex-wrap items-center gap-x-1 text-[14px]">
                            <span className="font-bold text-[var(--p-ink)]">
                              {t.displayName}
                            </span>
                            <span className="text-[var(--p-ink-muted)]">
                              @{t.handle}
                            </span>
                            <span className="text-[var(--p-ink-muted)]">·</span>
                            <span className="font-mono-data text-xs text-[var(--p-ink-muted)]">
                              {t.postedAgo}
                            </span>
                          </div>

                          <p className="mt-1 whitespace-pre-line text-[15px] leading-[1.45] text-[var(--p-ink)]">
                            {t.body}
                          </p>

                          {t.hashtags.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1.5 text-sm text-[var(--p-accent)]">
                              {t.hashtags.map((h) => (
                                <span key={h}>
                                  {h.startsWith("#") ? h : `#${h}`}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="mt-2.5 flex items-center justify-between max-w-sm font-mono-data text-xs text-[var(--p-ink-muted)]">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedIds((prev) => ({
                                  ...prev,
                                  [item.id]: !showAllReplies,
                                }))
                              }
                              className="inline-flex items-center gap-1 hover:text-[var(--p-accent)]"
                            >
                              <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
                              {t.repliesCount + p.replies.length}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setReposted((prev) => ({
                                  ...prev,
                                  [t.id]: !isReposted,
                                }))
                              }
                              className={`inline-flex items-center gap-1 transition hover:text-[var(--p-repost)] ${
                                isReposted ? "text-[var(--p-repost)]" : ""
                              }`}
                            >
                              <Repeat2 className="h-4 w-4" strokeWidth={1.75} />
                              {t.reposts + (isReposted ? 1 : 0)}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setLiked((prev) => ({ ...prev, [t.id]: !isLiked }))
                              }
                              className={`inline-flex items-center gap-1 transition hover:text-[var(--p-like)] ${
                                isLiked ? "text-[var(--p-like)]" : ""
                              }`}
                            >
                              <Heart
                                className="h-4 w-4"
                                strokeWidth={1.75}
                                fill={isLiked ? "currentColor" : "none"}
                              />
                              {t.likes + (isLiked ? 1 : 0)}
                            </button>
                            <button
                              type="button"
                              onClick={() => onBookmark(item.id)}
                              className={`hover:text-[var(--p-accent)] ${
                                item.isBookmarked ? "text-[var(--p-accent)]" : ""
                              }`}
                              aria-label="Bookmark thread"
                            >
                              <Bookmark
                                className="h-4 w-4"
                                strokeWidth={1.75}
                                fill={item.isBookmarked ? "currentColor" : "none"}
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Replies & Quote-Tweets */}
                {p.replies.length > 0 && (
                  <div className="mt-3 space-y-2.5 pl-12">
                    {p.replies
                      .slice(0, showAllReplies ? p.replies.length : 2)
                      .map((r) => (
                        <div
                          key={r.id}
                          className={`text-sm ${
                            r.isQuoteTweet
                              ? "rounded-xl border border-[var(--p-border)] p-3"
                              : "border-t border-[var(--p-border-subtle)] pt-2.5"
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-x-1.5 text-xs">
                            <span className="font-bold text-[var(--p-ink)]">
                              {r.displayName}
                            </span>
                            <span className="text-[var(--p-ink-muted)]">
                              @{r.handle}
                            </span>
                            <span className="ml-auto text-[11px] text-[var(--p-ink-muted)]">
                              {r.stance}
                            </span>
                          </div>
                          <p className="mt-1 leading-snug text-[var(--p-ink)]">
                            {r.body}
                          </p>
                          {r.isQuoteTweet && lead && (
                            <div className="mt-2 rounded-lg border border-[var(--p-border)] bg-[var(--p-surface-alt)] px-2.5 py-2 text-xs text-[var(--p-ink-muted)]">
                              <span className="font-semibold text-[var(--p-ink)]">
                                @{lead.handle}:
                              </span>{" "}
                              <span className="line-clamp-2">{lead.body}</span>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                )}

                {/* Subtle Thread Controls */}
                <div className="mt-3 flex flex-wrap items-center gap-3 pl-12 text-xs text-[var(--p-ink-muted)]">
                  {p.replies.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedIds((prev) => ({
                          ...prev,
                          [item.id]: !showAllReplies,
                        }))
                      }
                      className="font-medium text-[var(--p-accent)] hover:underline"
                    >
                      {showAllReplies
                        ? "Hide replies"
                        : `Show all ${p.replies.length} replies`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleExpand(item.id)}
                    disabled={expandingId === item.id}
                    className="inline-flex items-center gap-1 hover:text-[var(--p-ink)] disabled:opacity-50"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {expandingId === item.id ? "Writing..." : "More replies"}
                  </button>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setRemixOpenId((prev) => (prev === item.id ? null : item.id))
                      }
                      className="inline-flex items-center gap-1 hover:text-[var(--p-ink)]"
                    >
                      <Shuffle className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Remix
                    </button>
                    {remixOpenId === item.id && (
                      <div className="absolute left-0 bottom-7 z-20 flex gap-1 rounded-md border border-[var(--p-border)] bg-[var(--p-bg)] p-1 shadow-md">
                        {ALL_CONTENT_FORMATS.filter((f) => f !== "tweet").map(
                          (target: ContentFormat) => (
                            <button
                              key={target}
                              type="button"
                              onClick={() => {
                                setRemixOpenId(null);
                                void onRemix(item.id, target);
                              }}
                              className="rounded px-2.5 py-1 text-xs font-semibold text-[var(--p-ink)] hover:bg-[var(--p-surface-alt)]"
                            >
                              → {formatTheme[target].label}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                  <a
                    href={getExportUrl(item.id, "md")}
                    download
                    className="ml-auto inline-flex items-center gap-1 hover:text-[var(--p-ink)]"
                  >
                    <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                    MD
                  </a>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
