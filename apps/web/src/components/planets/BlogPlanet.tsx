"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Download,
  MessageSquarePlus,
  RefreshCw,
  Shuffle,
} from "lucide-react";
import { ALL_CONTENT_FORMATS, type BlogPayload, type ContentFormat } from "@channel92/shared";
import { formatTheme } from "@channel92/ui-tokens";
import type { PlanetViewProps } from "./types";

export function BlogPlanet({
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
  const [readingId, setReadingId] = useState<string | null>(null);
  const [expandingId, setExpandingId] = useState<string | null>(null);
  const [remixOpen, setRemixOpen] = useState(false);

  const blogItems = useMemo(
    () =>
      items.filter(
        (it): it is typeof it & { payload: BlogPayload } =>
          it.payload.format === "blog"
      ),
    [items]
  );

  const activeEssay = useMemo(
    () => blogItems.find((it) => it.id === readingId) ?? null,
    [blogItems, readingId]
  );

  const handleExpandLetters = async (id: string) => {
    setExpandingId(id);
    try {
      await onExpand(id);
    } finally {
      setExpandingId(null);
    }
  };

  return (
    <div className="planet-blog min-h-full bg-[var(--p-bg)] text-[var(--p-ink)]">
      {/* Magazine Masthead */}
      <header className="border-b border-[var(--p-border)] bg-[var(--p-surface)] px-6 py-7 sm:px-10">
        <div className="mx-auto flex max-w-3xl flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif-display text-3xl font-medium tracking-[-0.02em] text-[var(--p-ink)] sm:text-4xl">
              The {channel.name} Review
            </h1>
            <p className="mt-1 font-serif-display text-sm italic text-[var(--p-ink-muted)]">
              Independent essays &amp; correspondence on {channel.interests.slice(0, 4).join(", ")}
            </p>
          </div>
          <button
            type="button"
            onClick={onGenerate}
            disabled={generating}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--p-accent)] px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`}
              strokeWidth={1.75}
            />
            {generating ? "Commissioning..." : "Publish New Essays"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-6 py-8 sm:px-10">
        {loading && blogItems.length === 0 ? (
          <div className="py-16 text-center font-serif-display text-base italic text-[var(--p-ink-muted)]">
            Setting type...
          </div>
        ) : blogItems.length === 0 ? (
          <div className="border-y border-[var(--p-border)] py-14 text-center">
            <p className="font-serif-display text-2xl font-medium text-[var(--p-ink)]">
              {generating ? "Commissioning the first issue..." : "This issue is empty"}
            </p>
            <p className="mt-2 text-sm text-[var(--p-ink-muted)]">
              {generating
                ? "Writing long-form essays with distinct voices and opinionated reader letters..."
                : "Publish a wave of essays to build this universe's magazine."}
            </p>
            {!generating && (
              <button
                type="button"
                onClick={onGenerate}
                className="mt-5 rounded-md bg-[var(--p-accent)] px-4 py-2 text-xs font-semibold text-white"
              >
                Publish Issue
              </button>
            )}
          </div>
        ) : activeEssay ? (
          /* Full Serene 65ch Reading View */
          <article className="mx-auto max-w-[65ch]">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--p-border)] pb-3 text-xs text-[var(--p-ink-muted)]">
              <button
                type="button"
                onClick={() => setReadingId(null)}
                className="inline-flex items-center gap-1.5 font-medium text-[var(--p-ink)] hover:text-[var(--p-accent)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                Back to issue ({blogItems.length})
              </button>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onBookmark(activeEssay.id)}
                  className={`inline-flex items-center gap-1 hover:text-[var(--p-ink)] ${
                    activeEssay.isBookmarked ? "text-[var(--p-accent)] font-semibold" : ""
                  }`}
                >
                  <Bookmark
                    className="h-3.5 w-3.5"
                    strokeWidth={1.75}
                    fill={activeEssay.isBookmarked ? "currentColor" : "none"}
                  />
                  {activeEssay.isBookmarked ? "Saved" : "Save"}
                </button>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setRemixOpen((v) => !v)}
                    className="inline-flex items-center gap-1 hover:text-[var(--p-ink)]"
                  >
                    <Shuffle className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Remix
                  </button>
                  {remixOpen && (
                    <div className="absolute right-0 top-7 z-20 flex gap-1 rounded-md border border-[var(--p-border)] bg-[var(--p-surface)] p-1 shadow-md">
                      {ALL_CONTENT_FORMATS.filter((f) => f !== "blog").map(
                        (target: ContentFormat) => (
                          <button
                            key={target}
                            type="button"
                            onClick={() => {
                              setRemixOpen(false);
                              void onRemix(activeEssay.id, target);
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
                  href={getExportUrl(activeEssay.id, "md")}
                  download
                  className="inline-flex items-center gap-1 hover:text-[var(--p-ink)]"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Export
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--p-ink-muted)]">
              <span className="font-semibold text-[var(--p-accent)]">
                {activeEssay.payload.publication}
              </span>
              <span>·</span>
              <span>By {activeEssay.payload.authorName}</span>
              <span>·</span>
              <span className="font-mono-data">
                {activeEssay.payload.readTimeMin} min read
              </span>
            </div>

            <h2 className="font-serif-display mt-3 text-3xl font-medium leading-[1.14] tracking-[-0.02em] text-[var(--p-ink)] sm:text-4xl">
              {activeEssay.payload.title}
            </h2>

            <p className="font-serif-display mt-3 text-lg italic leading-relaxed text-[var(--p-ink-muted)]">
              {activeEssay.payload.subtitle}
            </p>

            <blockquote className="my-7 border-l-2 border-[var(--p-accent)] pl-5 font-serif-display text-lg italic leading-relaxed text-[var(--p-ink)]">
              &ldquo;{activeEssay.payload.pullQuote}&rdquo;
            </blockquote>

            <div className="space-y-7">
              {activeEssay.payload.sections.map((sec, idx) => (
                <section key={idx} className="space-y-2.5">
                  <h3 className="font-serif-display text-xl font-medium text-[var(--p-ink)]">
                    {sec.heading}
                  </h3>
                  <p className="whitespace-pre-line text-[16px] leading-[1.78] text-[var(--p-ink)]/90">
                    {sec.body}
                  </p>
                </section>
              ))}
            </div>

            <div className="mt-10 border-t border-[var(--p-border)] pt-5 text-xs leading-relaxed text-[var(--p-ink-muted)]">
              <strong className="font-semibold text-[var(--p-ink)]">
                {activeEssay.payload.authorName}
              </strong>{" "}
              — {activeEssay.payload.authorBio}
            </div>

            {/* Reader Letters */}
            <section className="mt-10 border-t border-[var(--p-border)] pt-7">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="font-serif-display text-xl font-medium text-[var(--p-ink)]">
                  Letters &amp; Responses ({activeEssay.payload.comments.length})
                </h3>
                <button
                  type="button"
                  onClick={() => void handleExpandLetters(activeEssay.id)}
                  disabled={expandingId === activeEssay.id}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--p-border)] px-3 py-1.5 text-xs font-medium text-[var(--p-ink)] hover:bg-[var(--p-surface-alt)] disabled:opacity-50"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {expandingId === activeEssay.id ? "Writing..." : "More letters"}
                </button>
              </div>

              <div className="divide-y divide-[var(--p-border-subtle)]">
                {activeEssay.payload.comments.map((c) => (
                  <div key={c.id} className="py-4 first:pt-0">
                    <div className="flex items-center gap-2 text-xs text-[var(--p-ink-muted)]">
                      <span className="font-semibold text-[var(--p-ink)]">
                        {c.author}
                      </span>
                      <span>· {c.stance}</span>
                      <span className="ml-auto font-mono-data">{c.postedAgo}</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-[1.68] text-[var(--p-ink)]/90">
                      {c.body}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </article>
        ) : (
          /* Magazine Issue Front Page (Lead Feature + Archive Index) */
          <div className="space-y-10">
            {blogItems[0] && (
              <article className="border-b border-[var(--p-border)] pb-9">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--p-ink-muted)]">
                  <span className="font-semibold text-[var(--p-accent)]">
                    {blogItems[0].payload.publication}
                  </span>
                  <span>·</span>
                  <span>{blogItems[0].payload.authorName}</span>
                  <span>·</span>
                  <span className="font-mono-data">
                    {blogItems[0].payload.readTimeMin} min read
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReadingId(blogItems[0]!.id)}
                  className="mt-2 block text-left"
                >
                  <h2 className="font-serif-display text-3xl font-medium leading-[1.14] tracking-[-0.02em] text-[var(--p-ink)] hover:text-[var(--p-accent)] sm:text-4xl">
                    {blogItems[0].payload.title}
                  </h2>
                </button>
                <p className="font-serif-display mt-3 max-w-[60ch] text-lg italic leading-relaxed text-[var(--p-ink-muted)]">
                  {blogItems[0].payload.subtitle}
                </p>
                <blockquote className="mt-5 max-w-[58ch] border-l-2 border-[var(--p-accent)] pl-4 font-serif-display text-base italic text-[var(--p-ink)]">
                  &ldquo;{blogItems[0].payload.pullQuote}&rdquo;
                </blockquote>
                <button
                  type="button"
                  onClick={() => setReadingId(blogItems[0]!.id)}
                  className="mt-5 text-xs font-semibold text-[var(--p-accent)] hover:underline"
                >
                  Read full essay ({blogItems[0].payload.comments.length} reader letters) →
                </button>
              </article>
            )}

            {blogItems.length > 1 && (
              <div className="divide-y divide-[var(--p-border)]">
                {blogItems.slice(1).map((item) => (
                  <article key={item.id} className="py-6 first:pt-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--p-ink-muted)]">
                      <span className="font-semibold text-[var(--p-accent)]">
                        {item.payload.publication}
                      </span>
                      <span>·</span>
                      <span>{item.payload.authorName}</span>
                      <span>·</span>
                      <span className="font-mono-data">
                        {item.payload.readTimeMin} min
                      </span>
                      <span className="ml-auto font-mono-data">
                        {item.payload.comments.length} letters
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReadingId(item.id)}
                      className="mt-1.5 block text-left"
                    >
                      <h3 className="font-serif-display text-2xl font-medium leading-snug text-[var(--p-ink)] hover:text-[var(--p-accent)]">
                        {item.payload.title}
                      </h3>
                    </button>
                    <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-[var(--p-ink-muted)]">
                      {item.payload.subtitle}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
