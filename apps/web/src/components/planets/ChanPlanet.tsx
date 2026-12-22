"use client";

import React, { useMemo, useState } from "react";
import { Bookmark, Download, Grid2X2, List, MessageSquarePlus, RefreshCw } from "lucide-react";
import type { ChanPayload } from "@channel92/shared";
import { slugifyChannel, type PlanetViewProps } from "./types";

export function ChanPlanet({
  channel,
  items,
  loading,
  generating,
  onGenerate,
  onBookmark,
  onExpand,
  getExportUrl,
}: PlanetViewProps) {
  const [viewMode, setViewMode] = useState<"index" | "catalog">("index");
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [highlightedPostNo, setHighlightedPostNo] = useState<number | null>(null);
  const [bumpingId, setBumpingId] = useState<string | null>(null);

  const boardCode = `/${slugifyChannel(channel.name, 4)}/`;

  const chanItems = useMemo(
    () =>
      items.filter(
        (it): it is typeof it & { payload: ChanPayload } =>
          it.payload.format === "chan"
      ),
    [items]
  );

  const displayedThreads = useMemo(() => {
    if (selectedThreadId) {
      const found = chanItems.find((it) => it.id === selectedThreadId);
      return found ? [found] : chanItems;
    }
    return chanItems;
  }, [chanItems, selectedThreadId]);

  const handleBump = async (id: string) => {
    setBumpingId(id);
    try {
      await onExpand(id);
    } finally {
      setBumpingId(null);
    }
  };

  return (
    <div className="planet-chan min-h-full bg-[var(--p-bg)] text-[var(--p-body)]">
      {/* Classic Imageboard Header */}
      <header className="border-b border-[var(--p-border)] px-5 py-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--p-ink)]">
          {boardCode} — {channel.name}
        </h1>
        <p className="mt-1 text-xs text-[var(--p-ink-muted)]">
          {channel.interests.join(" / ")}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 font-mono-data text-xs">
          <button
            type="button"
            onClick={() => {
              setSelectedThreadId(null);
              setViewMode("index");
            }}
            className={`inline-flex items-center gap-1 hover:underline ${
              viewMode === "index" && !selectedThreadId
                ? "font-bold text-[var(--p-accent)]"
                : "text-[var(--p-ink)]"
            }`}
          >
            <List className="h-3.5 w-3.5" strokeWidth={1.75} />
            [Index]
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedThreadId(null);
              setViewMode("catalog");
            }}
            className={`inline-flex items-center gap-1 hover:underline ${
              viewMode === "catalog" && !selectedThreadId
                ? "font-bold text-[var(--p-accent)]"
                : "text-[var(--p-ink)]"
            }`}
          >
            <Grid2X2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            [Catalog]
          </button>
          <button
            type="button"
            onClick={onGenerate}
            disabled={generating}
            className="inline-flex items-center gap-1 font-bold text-[var(--p-accent)] hover:underline disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`}
              strokeWidth={1.75}
            />
            {generating ? "[Generating...]" : "[New Threads]"}
          </button>
          {selectedThreadId && (
            <button
              type="button"
              onClick={() => setSelectedThreadId(null)}
              className="font-bold text-[var(--p-quote)] hover:underline"
            >
              [Return to Board]
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-5 py-6">
        {loading && chanItems.length === 0 ? (
          <div className="py-16 text-center font-mono-data text-xs text-[var(--p-ink-muted)]">
            Loading {boardCode}...
          </div>
        ) : chanItems.length === 0 ? (
          <div className="border border-[var(--p-border)] bg-[var(--p-surface)] p-8 text-center">
            <p className="text-sm font-bold text-[var(--p-ink)]">
              {generating ? `Spinning up ${boardCode} threads...` : `${boardCode} is quiet`}
            </p>
            <p className="mt-1 text-xs text-[var(--p-ink-muted)]">
              {generating
                ? "Generating anonymous OPs, greentext, and skeptical reply chains..."
                : "Start a fresh batch of board threads for this universe."}
            </p>
            {!generating && (
              <button
                type="button"
                onClick={onGenerate}
                className="mt-4 border border-[var(--p-border)] bg-[var(--p-bg)] px-4 py-1.5 font-mono-data text-xs font-bold text-[var(--p-ink)] hover:bg-[var(--p-surface-alt)]"
              >
                [Populate {boardCode}]
              </button>
            )}
          </div>
        ) : viewMode === "catalog" && !selectedThreadId ? (
          /* Authentic Dense Catalog Grid */
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {chanItems.map((item) => {
              const p = item.payload;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedThreadId(item.id);
                    setViewMode("index");
                  }}
                  className="flex flex-col justify-between border border-[var(--p-border)] bg-[var(--p-surface)] p-3.5 text-left transition hover:border-[var(--p-accent)]"
                >
                  <div>
                    <div className="mb-1.5 flex items-center justify-between font-mono-data text-[11px] text-[var(--p-ink-muted)]">
                      <span className="font-bold text-[var(--p-name)]">{p.board}</span>
                      <span>R: {p.replies.length}</span>
                    </div>
                    <h2 className="text-sm font-bold leading-snug text-[var(--p-accent)]">
                      {p.subject}
                    </h2>
                    {p.op.greentext[0] && (
                      <p className="mt-1.5 line-clamp-2 font-mono-data text-xs text-[var(--p-greentext)]">
                        {p.op.greentext[0].startsWith(">")
                          ? p.op.greentext[0]
                          : `>${p.op.greentext[0]}`}
                      </p>
                    )}
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[var(--p-body)]">
                      {p.op.body}
                    </p>
                  </div>
                  <div className="mt-3 border-t border-[var(--p-border-subtle)] pt-2 font-mono-data text-[10px] text-[var(--p-ink-muted)]">
                    No.{p.op.postNo} · Click to open thread
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          /* Classic Board Index / Single Thread View */
          <div className="divide-y divide-[var(--p-border)]">
            {displayedThreads.map((item) => {
              const p = item.payload;
              const isSingle = selectedThreadId === item.id;
              const visibleReplies = isSingle ? p.replies : p.replies.slice(0, 5);

              return (
                <article key={item.id} className="py-6 first:pt-0">
                  {/* OP Block */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs">
                      <span className="font-bold text-[var(--p-accent)]">
                        {p.subject}
                      </span>
                      <span className="font-bold text-[var(--p-name)]">
                        {p.op.author}
                      </span>
                      <span className="font-mono-data text-[11px] text-[var(--p-ink-muted)]">
                        {p.op.timestamp}
                      </span>
                      <span className="font-mono-data text-[11px] text-[var(--p-ink-muted)]">
                        No.{p.op.postNo}
                      </span>

                      <div className="ml-auto flex items-center gap-2 font-mono-data text-[11px]">
                        {!isSingle && (
                          <button
                            type="button"
                            onClick={() => setSelectedThreadId(item.id)}
                            className="font-bold text-[var(--p-ink)] hover:underline"
                          >
                            [Reply ({p.replies.length})]
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleBump(item.id)}
                          disabled={bumpingId === item.id}
                          className="inline-flex items-center gap-1 font-bold text-[var(--p-accent)] hover:underline disabled:opacity-50"
                        >
                          <MessageSquarePlus className="h-3 w-3" strokeWidth={1.75} />
                          {bumpingId === item.id ? "[Bumping...]" : "[Bump]"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onBookmark(item.id)}
                          className="inline-flex items-center gap-0.5 text-[var(--p-ink-muted)] hover:text-[var(--p-ink)]"
                        >
                          <Bookmark
                            className="h-3 w-3"
                            strokeWidth={1.75}
                            fill={item.isBookmarked ? "currentColor" : "none"}
                          />
                        </button>
                        <a
                          href={getExportUrl(item.id, "md")}
                          download
                          className="text-[var(--p-ink-muted)] hover:text-[var(--p-ink)]"
                          title="Export thread"
                        >
                          <Download className="h-3 w-3" strokeWidth={1.75} />
                        </a>
                      </div>
                    </div>

                    {p.op.greentext.length > 0 && (
                      <div className="space-y-0.5 font-mono-data text-[13px] text-[var(--p-greentext)]">
                        {p.op.greentext.map((g, i) => (
                          <p key={i}>{g.startsWith(">") ? g : `>${g}`}</p>
                        ))}
                      </div>
                    )}

                    <p className="max-w-[68ch] text-sm leading-relaxed text-[var(--p-body)]">
                      {p.op.body}
                    </p>
                  </div>

                  {/* Sequential Flat Reply Blocks */}
                  <div className="mt-3 space-y-2 pl-2 sm:pl-6">
                    {visibleReplies.map((r) => {
                      const highlighted = highlightedPostNo === r.postNo;
                      return (
                        <div
                          key={r.postNo}
                          className={`inline-block w-full max-w-[66ch] border px-3.5 py-2.5 transition ${
                            highlighted
                              ? "border-[var(--p-quote)] bg-[var(--p-surface-alt)]"
                              : "border-[var(--p-border)] bg-[var(--p-surface)]"
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-x-2 text-xs">
                            <span className="font-bold text-[var(--p-name)]">
                              {r.author}
                            </span>
                            <span className="font-mono-data text-[11px] text-[var(--p-ink-muted)]">
                              {r.timestamp}
                            </span>
                            <span className="font-mono-data text-[11px] text-[var(--p-ink-muted)]">
                              No.{r.postNo}
                            </span>
                            <span className="ml-auto text-[11px] italic text-[var(--p-ink-muted)]">
                              {r.stance}
                            </span>
                          </div>

                          {r.quotes.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1.5 font-mono-data text-xs">
                              {r.quotes.map((q) => (
                                <button
                                  key={q}
                                  type="button"
                                  onClick={() =>
                                    setHighlightedPostNo((prev) =>
                                      prev === q ? null : q
                                    )
                                  }
                                  className="text-[var(--p-quote)] underline decoration-dotted hover:decoration-solid"
                                >
                                  &gt;&gt;{q}
                                  {q === p.op.postNo ? " (OP)" : ""}
                                </button>
                              ))}
                            </div>
                          )}

                          {r.greentext.map((g, i) => (
                            <p
                              key={i}
                              className="mt-0.5 font-mono-data text-[13px] text-[var(--p-greentext)]"
                            >
                              {g.startsWith(">") ? g : `>${g}`}
                            </p>
                          ))}

                          <p className="mt-1 text-sm leading-relaxed text-[var(--p-body)]">
                            {r.body}
                          </p>
                        </div>
                      );
                    })}

                    {!isSingle && p.replies.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setSelectedThreadId(item.id)}
                        className="block pt-1 font-mono-data text-xs font-bold text-[var(--p-ink)] hover:underline"
                      >
                        [Show all {p.replies.length} replies]
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
