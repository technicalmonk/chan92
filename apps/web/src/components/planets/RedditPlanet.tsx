"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowBigDown,
  ArrowBigUp,
  Bookmark,
  Download,
  Flame,
  MessageSquare,
  MessageSquarePlus,
  RefreshCw,
  Shuffle,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Zap,
} from "lucide-react";
import { ALL_CONTENT_FORMATS, type ContentFormat, type RedditPayload } from "@channel92/shared";
import { formatTheme } from "@channel92/ui-tokens";
import { slugifyChannel, type PlanetViewProps } from "./types";

type RedditSort = "hot" | "controversial" | "new";

export function RedditPlanet({
  channel,
  items,
  loading,
  generating,
  onGenerate,
  onBookmark,
  onFeedback,
  onExpand,
  onRemix,
  getExportUrl,
}: PlanetViewProps) {
  const [sort, setSort] = useState<RedditSort>("hot");
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [votes, setVotes] = useState<Record<string, -1 | 0 | 1>>({});
  const [expandingId, setExpandingId] = useState<string | null>(null);
  const [remixOpenId, setRemixOpenId] = useState<string | null>(null);

  const subSlug = `r/${slugifyChannel(channel.name, 22)}`;

  const redditItems = useMemo(() => {
    const filtered = items.filter(
      (it): it is typeof it & { payload: RedditPayload } =>
        it.payload.format === "reddit"
    );
    const list = [...filtered];
    if (sort === "hot") {
      list.sort((a, b) => b.payload.upvotes - a.payload.upvotes);
    } else if (sort === "controversial") {
      list.sort((a, b) => a.payload.upvoteRatio - b.payload.upvoteRatio);
    }
    return list;
  }, [items, sort]);

  const toggleVote = (id: string, dir: 1 | -1) => {
    setVotes((prev) => ({
      ...prev,
      [id]: prev[id] === dir ? 0 : dir,
    }));
  };

  const handleExpand = async (id: string) => {
    setExpandingId(id);
    setOpenIds((prev) => ({ ...prev, [id]: true }));
    try {
      await onExpand(id);
    } finally {
      setExpandingId(null);
    }
  };

  return (
    <div className="planet-reddit min-h-full bg-[var(--p-bg)] text-[var(--p-ink)]">
      {/* Authentic Subreddit Header Bar */}
      <div className="border-b border-[var(--p-border)] bg-[var(--p-surface)] px-5 py-4 sm:px-8">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--p-accent)] text-sm font-bold text-white">
                r/
              </span>
              <div>
                <h1 className="text-xl font-bold leading-tight text-[var(--p-ink)]">
                  {subSlug}
                </h1>
                <p className="text-xs text-[var(--p-ink-muted)]">
                  {channel.name} · {channel.interests.slice(0, 4).join(", ")}
                </p>
              </div>
            </div>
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
            {generating ? "Posting..." : "New Posts"}
          </button>
        </div>

        {/* Classic Sort Bar */}
        <div className="mx-auto mt-4 flex max-w-3xl items-center gap-2 border-t border-[var(--p-border-subtle)] pt-3 text-xs font-semibold">
          {(
            [
              { id: "hot", label: "Hot", Icon: Flame },
              { id: "controversial", label: "Controversial", Icon: Zap },
              { id: "new", label: "New", Icon: Sparkles },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = sort === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSort(id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition ${
                  active
                    ? "bg-[var(--p-accent-soft)] text-[var(--p-accent)]"
                    : "text-[var(--p-ink-muted)] hover:bg-[var(--p-surface-alt)] hover:text-[var(--p-ink)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                {label}
              </button>
            );
          })}
          <span className="ml-auto font-mono-data text-[11px] font-normal text-[var(--p-ink-muted)]">
            {redditItems.length} threads
          </span>
        </div>
      </div>

      {/* Forum Post Stream */}
      <div className="mx-auto max-w-3xl space-y-2.5 px-4 py-5 sm:px-8">
        {loading && redditItems.length === 0 ? (
          <div className="rounded-md border border-[var(--p-border)] bg-[var(--p-surface)] p-10 text-center text-sm text-[var(--p-ink-muted)]">
            Loading {subSlug}...
          </div>
        ) : redditItems.length === 0 ? (
          <div className="rounded-md border border-[var(--p-border)] bg-[var(--p-surface)] p-10 text-center">
            <p className="text-base font-bold text-[var(--p-ink)]">
              {generating ? `Populating ${subSlug}...` : `${subSlug} has no posts yet`}
            </p>
            <p className="mt-1 text-xs text-[var(--p-ink-muted)]">
              {generating
                ? "Spinning up opinionated threads and contrasting comment trees..."
                : "Generate a wave of threads to bring this subreddit to life."}
            </p>
            {!generating && (
              <button
                type="button"
                onClick={onGenerate}
                className="mt-4 rounded-full bg-[var(--p-accent)] px-4 py-2 text-xs font-bold text-white"
              >
                Populate {subSlug}
              </button>
            )}
          </div>
        ) : (
          redditItems.map((item) => {
            const p = item.payload;
            const vote = votes[item.id] ?? 0;
            const score = p.upvotes + vote;
            const isOpen = Boolean(openIds[item.id]);
            const totalComments =
              p.comments.length +
              p.comments.reduce((acc, c) => acc + c.replies.length, 0);

            return (
              <article
                key={item.id}
                className="flex overflow-hidden rounded-md border border-[var(--p-border)] bg-[var(--p-surface)] transition hover:border-[var(--p-ink-muted)]/50"
              >
                {/* Authentic Left Vote Gutter */}
                <div className="flex w-11 shrink-0 flex-col items-center gap-0.5 bg-[var(--p-surface-alt)] py-3">
                  <button
                    type="button"
                    aria-label="Upvote"
                    onClick={() => toggleVote(item.id, 1)}
                    className={`rounded p-0.5 transition hover:bg-[var(--p-border-subtle)] ${
                      vote === 1 ? "text-[var(--p-accent)]" : "text-[var(--p-ink-muted)]"
                    }`}
                  >
                    <ArrowBigUp
                      className="h-5 w-5"
                      strokeWidth={1.75}
                      fill={vote === 1 ? "currentColor" : "none"}
                    />
                  </button>
                  <span
                    className={`font-mono-data text-[11px] font-bold ${
                      vote === 1
                        ? "text-[var(--p-accent)]"
                        : vote === -1
                          ? "text-[var(--p-downvote)]"
                          : "text-[var(--p-ink)]"
                    }`}
                  >
                    {score >= 1000 ? `${(score / 1000).toFixed(1)}k` : score}
                  </span>
                  <button
                    type="button"
                    aria-label="Downvote"
                    onClick={() => toggleVote(item.id, -1)}
                    className={`rounded p-0.5 transition hover:bg-[var(--p-border-subtle)] ${
                      vote === -1 ? "text-[var(--p-downvote)]" : "text-[var(--p-ink-muted)]"
                    }`}
                  >
                    <ArrowBigDown
                      className="h-5 w-5"
                      strokeWidth={1.75}
                      fill={vote === -1 ? "currentColor" : "none"}
                    />
                  </button>
                </div>

                {/* Main Post Content */}
                <div className="min-w-0 flex-1 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-[var(--p-ink-muted)]">
                    <span className="font-bold text-[var(--p-ink)]">{p.subreddit}</span>
                    <span>•</span>
                    <span>Posted by u/{p.author}</span>
                    <span className="font-mono-data">{p.postedAgo}</span>
                    {p.flair && (
                      <span className="rounded bg-[var(--p-surface-alt)] px-2 py-0.5 font-medium text-[var(--p-ink)]">
                        {p.flair}
                      </span>
                    )}
                    <span className="ml-auto font-mono-data">
                      {Math.round(p.upvoteRatio * 100)}% upvoted
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenIds((prev) => ({ ...prev, [item.id]: !isOpen }))
                    }
                    className="mt-1.5 block text-left"
                  >
                    <h2 className="text-[17px] font-semibold leading-snug text-[var(--p-ink)] hover:text-[var(--p-link)]">
                      {p.title}
                    </h2>
                  </button>

                  <p
                    className={`mt-2 max-w-[68ch] whitespace-pre-line text-sm leading-relaxed text-[var(--p-ink)]/90 ${
                      isOpen ? "" : "line-clamp-3"
                    }`}
                  >
                    {p.body}
                  </p>

                  {/* Action Row */}
                  <div className="mt-3 flex flex-wrap items-center gap-1 text-xs font-semibold text-[var(--p-ink-muted)]">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenIds((prev) => ({ ...prev, [item.id]: !isOpen }))
                      }
                      className="inline-flex items-center gap-1.5 rounded px-2 py-1 hover:bg-[var(--p-surface-alt)] hover:text-[var(--p-ink)]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {totalComments} Comments
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleExpand(item.id)}
                      disabled={expandingId === item.id}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-[var(--p-surface-alt)] hover:text-[var(--p-ink)] disabled:opacity-50"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {expandingId === item.id ? "Generating..." : "More Replies"}
                    </button>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setRemixOpenId((prev) => (prev === item.id ? null : item.id))
                        }
                        className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-[var(--p-surface-alt)] hover:text-[var(--p-ink)]"
                      >
                        <Shuffle className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Crosspost
                      </button>
                      {remixOpenId === item.id && (
                        <div className="absolute left-0 bottom-8 z-20 flex gap-1 rounded-md border border-[var(--p-border)] bg-[var(--p-surface)] p-1 shadow-md">
                          {ALL_CONTENT_FORMATS.filter((f) => f !== "reddit").map(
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

                    <button
                      type="button"
                      onClick={() => onBookmark(item.id)}
                      className={`inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-[var(--p-surface-alt)] ${
                        item.isBookmarked ? "text-[var(--p-accent)]" : ""
                      }`}
                    >
                      <Bookmark
                        className="h-3.5 w-3.5"
                        strokeWidth={1.75}
                        fill={item.isBookmarked ? "currentColor" : "none"}
                      />
                      {item.isBookmarked ? "Saved" : "Save"}
                    </button>

                    <a
                      href={getExportUrl(item.id, "md")}
                      download
                      className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-[var(--p-surface-alt)] hover:text-[var(--p-ink)]"
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                      MD
                    </a>

                    <div className="ml-auto flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onFeedback(item.id, "more_like_this")}
                        title="More threads like this"
                        className="rounded p-1 hover:bg-[var(--p-surface-alt)] hover:text-[var(--p-ink)]"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onFeedback(item.id, "less_like_this")}
                        title="Fewer threads like this"
                        className="rounded p-1 hover:bg-[var(--p-surface-alt)] hover:text-[var(--p-ink)]"
                      >
                        <ThumbsDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>

                  {/* Collapsible Nested Comment Tree */}
                  {isOpen && (
                    <div className="mt-4 space-y-4 border-t border-[var(--p-border-subtle)] pt-4">
                      {p.comments.map((c) => (
                        <div
                          key={c.id}
                          className="border-l-2 border-[var(--p-border)] pl-3.5"
                        >
                          <div className="flex flex-wrap items-center gap-x-2 text-xs">
                            <span className="font-bold text-[var(--p-ink)]">
                              u/{c.author}
                            </span>
                            <span className="text-[11px] text-[var(--p-ink-muted)]">
                              {c.stance}
                            </span>
                            <span className="font-mono-data text-[11px] text-[var(--p-ink-muted)]">
                              • {c.postedAgo}
                            </span>
                            <span className="ml-auto font-mono-data text-[11px] text-[var(--p-ink-muted)]">
                              {c.upvotes} pts
                            </span>
                          </div>
                          <p className="mt-1 max-w-[65ch] text-sm leading-relaxed text-[var(--p-ink)]">
                            {c.body}
                          </p>
                          {c.replies.length > 0 && (
                            <div className="mt-3 space-y-3 border-l-2 border-[var(--p-border-subtle)] pl-3.5">
                              {c.replies.map((r) => (
                                <div key={r.id}>
                                  <div className="flex flex-wrap items-center gap-x-2 text-xs">
                                    <span className="font-semibold text-[var(--p-ink)]">
                                      u/{r.author}
                                    </span>
                                    <span className="text-[11px] text-[var(--p-ink-muted)]">
                                      {r.stance}
                                    </span>
                                    <span className="ml-auto font-mono-data text-[11px] text-[var(--p-ink-muted)]">
                                      {r.upvotes} pts
                                    </span>
                                  </div>
                                  <p className="mt-1 text-sm leading-relaxed text-[var(--p-ink)]/90">
                                    {r.body}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
