"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  FileUp,
  Link2,
  LogOut,
  Plus,
  Trash2,
} from "lucide-react";
import { createApiClient } from "@channel92/api-client";
import {
  ALL_CONTENT_FORMATS,
  type Channel,
  type ContentFormat,
  type FeedItem,
  type Source,
} from "@channel92/shared";
import { formatTheme } from "@channel92/ui-tokens";
import { authClient } from "@/lib/auth/client";
import { AuthGate } from "./AuthGate";
import { FeedCard } from "./FeedCard";
import { ThemeToggle } from "./ThemeToggle";
import { BlogPlanet } from "./planets/BlogPlanet";
import { ChanPlanet } from "./planets/ChanPlanet";
import { RedditPlanet } from "./planets/RedditPlanet";
import { TweetPlanet } from "./planets/TweetPlanet";

const PLANET_TABS: {
  id: ContentFormat;
  glyph: string;
  label: string;
  accentVar: string;
}[] = [
  { id: "reddit", glyph: "r/", label: "Reddit", accentVar: "var(--fmt-reddit)" },
  { id: "chan", glyph: "/", label: "4chan", accentVar: "var(--fmt-chan)" },
  { id: "tweet", glyph: "@", label: "X Stream", accentVar: "var(--fmt-tweet)" },
  { id: "blog", glyph: "§", label: "Essays", accentVar: "var(--fmt-blog)" },
];

export function Channel92Shell() {
  const api = useMemo(() => createApiClient({ baseUrl: "" }), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [activePlanet, setActivePlanet] = useState<ContentFormat>("reddit");
  const [viewMode, setViewMode] = useState<"planet" | "saved">("planet");

  const [items, setItems] = useState<FeedItem[]>([]);
  const [savedItems, setSavedItems] = useState<FeedItem[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Track which channel+planet combos were already auto-populated this session
  const autoSeededRef = useRef<Set<string>>(new Set());

  // Create channel inline composer
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newInterests, setNewInterests] = useState("");
  const [newFormats, setNewFormats] = useState<ContentFormat[]>(ALL_CONTENT_FORMATS);
  const [creatingChannel, setCreatingChannel] = useState(false);

  // Right inspector state
  const [nudgeDraft, setNudgeDraft] = useState("");
  const [nudgeSaved, setNudgeSaved] = useState(false);
  const [channelSources, setChannelSources] = useState<Source[]>([]);
  const [sourceUrlDraft, setSourceUrlDraft] = useState("");
  const [sourceStatus, setSourceStatus] = useState<string | null>(null);
  const [busySource, setBusySource] = useState(false);

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) ?? null,
    [channels, activeChannelId]
  );

  const availablePlanets = useMemo(() => {
    if (!activeChannel) return PLANET_TABS;
    const enabled = new Set(activeChannel.enabledFormats);
    const list = PLANET_TABS.filter((p) => enabled.has(p.id));
    return list.length > 0 ? list : PLANET_TABS;
  }, [activeChannel]);

  // Keep activePlanet valid when switching channels
  useEffect(() => {
    if (!activeChannel) return;
    if (!activeChannel.enabledFormats.includes(activePlanet)) {
      setActivePlanet(activeChannel.enabledFormats[0] ?? "reddit");
    }
  }, [activeChannel, activePlanet]);

  const checkSessionAndLoad = useCallback(async () => {
    setCheckingAuth(true);
    try {
      const { data } = await authClient.getSession();
      if (!data?.user) {
        setUserEmail(null);
        return;
      }
      setUserEmail(data.user.email ?? data.user.name ?? "Reader");
      const res = await api.listChannels();
      setChannels(res.channels);
      if (res.channels[0]) {
        setActiveChannelId((prev) => prev ?? res.channels[0]!.id);
        setActivePlanet(res.channels[0]!.enabledFormats[0] ?? "reddit");
      }
    } catch {
      setUserEmail(null);
    } finally {
      setCheckingAuth(false);
    }
  }, [api]);

  useEffect(() => {
    void checkSessionAndLoad();
  }, [checkSessionAndLoad]);

  const generateForPlanet = useCallback(
    async (channelId: string, planet: ContentFormat, nudge?: string) => {
      setGenerating(true);
      setError(null);
      try {
        const count = planet === "blog" ? 3 : 4;
        const res = await api.generateBatch(channelId, {
          count,
          format: planet,
          nudge: nudge?.trim() || undefined,
        });
        setItems((prev) => {
          const existingIds = new Set(prev.map((i) => i.id));
          const fresh = res.items.filter((i) => !existingIds.has(i.id));
          return [...fresh, ...prev];
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Generation failed. Check AI Gateway credentials and try again."
        );
      } finally {
        setGenerating(false);
      }
    },
    [api]
  );

  const loadPlanetFeed = useCallback(async () => {
    if (!activeChannelId || viewMode !== "planet") return;
    setLoadingFeed(true);
    setError(null);
    try {
      const res = await api.getChannelFeed(activeChannelId, {
        format: activePlanet,
        limit: 20,
      });
      setItems(res.items);

      // Auto-populate an untouched planet on first visit so it immediately feels alive
      const seedKey = `${activeChannelId}:${activePlanet}`;
      if (res.items.length === 0 && !autoSeededRef.current.has(seedKey)) {
        autoSeededRef.current.add(seedKey);
        void generateForPlanet(activeChannelId, activePlanet);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load planet feed.");
    } finally {
      setLoadingFeed(false);
    }
  }, [activeChannelId, activePlanet, api, generateForPlanet, viewMode]);

  useEffect(() => {
    void loadPlanetFeed();
  }, [loadPlanetFeed]);

  useEffect(() => {
    if (viewMode === "saved" && userEmail) {
      void api
        .listBookmarks()
        .then((res) => setSavedItems(res.items))
        .catch(() => {});
    }
  }, [api, userEmail, viewMode]);

  useEffect(() => {
    setNudgeDraft(activeChannel?.activeNudge ?? "");
    setNudgeSaved(false);
    if (!activeChannel) {
      setChannelSources([]);
      return;
    }
    void api
      .listChannelSources(activeChannel.id)
      .then((res) => setChannelSources(res.sources))
      .catch(() => setChannelSources([]));
  }, [activeChannel, api]);

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    const interests = newInterests
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!newName.trim() || interests.length === 0) return;

    setCreatingChannel(true);
    setError(null);
    try {
      const res = await api.createChannel({
        name: newName.trim(),
        interests,
        enabledFormats: newFormats,
      });
      const firstPlanet = res.channel.enabledFormats[0] ?? "reddit";
      if (res.seededCount > 0) {
        autoSeededRef.current.add(`${res.channel.id}:${firstPlanet}`);
      }
      setChannels((prev) => [...prev, res.channel]);
      setActiveChannelId(res.channel.id);
      setActivePlanet(firstPlanet);
      setViewMode("planet");
      setNewName("");
      setNewInterests("");
      setShowCreate(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create channel.");
    } finally {
      setCreatingChannel(false);
    }
  };

  const handleTuneVibe = async (
    key: "tone" | "depth" | "friction",
    value: number
  ) => {
    if (!activeChannel) return;
    const nextVibe = { ...activeChannel.vibeConfig, [key]: value };
    setChannels((prev) =>
      prev.map((c) =>
        c.id === activeChannel.id ? { ...c, vibeConfig: nextVibe } : c
      )
    );
    await api
      .updateChannel(activeChannel.id, { vibeConfig: nextVibe })
      .catch(() => {});
  };

  const handleSaveNudge = async () => {
    if (!activeChannel) return;
    const nextNudge = nudgeDraft.trim() || null;
    const res = await api.updateChannel(activeChannel.id, {
      activeNudge: nextNudge,
    });
    setChannels((prev) =>
      prev.map((c) => (c.id === res.channel.id ? res.channel : c))
    );
    setNudgeSaved(true);
  };

  const handleDeleteChannel = async (channelId: string) => {
    await api.deleteChannel(channelId);
    setChannels((prev) => {
      const next = prev.filter((c) => c.id !== channelId);
      if (activeChannelId === channelId) {
        setActiveChannelId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleBookmark = async (id: string) => {
    const res = await api.toggleBookmark(id);
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, isBookmarked: res.bookmarked } : it))
    );
    if (!res.bookmarked) {
      setSavedItems((prev) => prev.filter((it) => it.id !== id));
    }
  };

  const handleExpandItem = async (id: string) => {
    setError(null);
    try {
      const res = await api.expandFeedItem(id, nudgeDraft.trim() || undefined);
      setItems((prev) => prev.map((it) => (it.id === id ? res.item : it)));
      setSavedItems((prev) => prev.map((it) => (it.id === id ? res.item : it)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not expand thread.");
    }
  };

  const handleRemixItem = async (id: string, targetFormat: ContentFormat) => {
    setError(null);
    try {
      await api.remixFeedItem(id, targetFormat);
      // Hop straight to the destination planet so the user sees the remixed thread
      setActivePlanet(targetFormat);
      setViewMode("planet");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remix thread.");
    }
  };

  const handleAddUrlSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChannel || !sourceUrlDraft.trim() || busySource) return;
    setBusySource(true);
    setSourceStatus(null);
    try {
      const res = await api.ingestUrlSource({
        url: sourceUrlDraft.trim(),
        channelId: activeChannel.id,
      });
      setChannelSources((prev) => [res.source, ...prev]);
      setSourceUrlDraft("");
      setSourceStatus(`Indexed "${res.source.title}" (${res.chunkCount} chunks).`);
    } catch (err) {
      setSourceStatus(err instanceof Error ? err.message : "URL ingestion failed.");
    } finally {
      setBusySource(false);
    }
  };

  const handleUploadFileSource = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeChannel || busySource) return;
    setBusySource(true);
    setSourceStatus("Uploading to storage...");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase();
      const sourceType =
        ext === "epub" ? "epub" : ext === "md" ? "md" : ext === "txt" ? "txt" : "pdf";
      const presigned = await api.presignSource({
        filename: file.name,
        contentType: file.type || "application/octet-stream",
        sourceType,
        title: file.name.replace(/\.[^.]+$/, ""),
        channelId: activeChannel.id,
      });
      const putRes = await fetch(presigned.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error(`Upload failed (${putRes.status})`);
      }
      setSourceStatus("Extracting & indexing passages...");
      const ingested = await api.ingestSource(presigned.source.id);
      setChannelSources((prev) => [ingested.source, ...prev]);
      setSourceStatus(`Attached "${ingested.source.title}" (${ingested.chunkCount} chunks).`);
    } catch (err) {
      setSourceStatus(err instanceof Error ? err.message : "File ingestion failed.");
    } finally {
      setBusySource(false);
      e.target.value = "";
    }
  };

  const handleSignOut = async () => {
    await authClient.signOut();
    setUserEmail(null);
    setChannels([]);
    setItems([]);
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-sm text-[var(--ink-muted)]">
        Loading Channel92...
      </div>
    );
  }

  if (!userEmail) {
    return <AuthGate onAuthenticated={() => void checkSessionAndLoad()} />;
  }

  const planetProps = activeChannel
    ? {
        channel: activeChannel,
        items,
        loading: loadingFeed,
        generating,
        onGenerate: () =>
          void generateForPlanet(
            activeChannel.id,
            activePlanet,
            nudgeDraft.trim() || undefined
          ),
        onBookmark: (id: string) => void handleBookmark(id),
        onFeedback: (id: string, signal: "more_like_this" | "less_like_this") =>
          void api.sendFeedback(id, signal),
        onExpand: handleExpandItem,
        onRemix: handleRemixItem,
        getExportUrl: (id: string, format?: "md" | "html" | "json") =>
          api.getExportUrl(id, format),
      }
    : null;

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[var(--bg)] text-[var(--ink)] lg:grid-cols-[248px_minmax(0,1fr)_288px]">
      {/* Left Rail: Universe (Channel) Dial */}
      <aside className="flex flex-col border-b border-[var(--rule)] bg-[var(--surface)] lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between border-b border-[var(--rule)] px-5 py-4">
          <div className="flex items-baseline gap-2">
            <span
              className="inline-block h-2 w-2 rounded-full bg-[var(--accent)]"
              aria-hidden="true"
            />
            <span className="font-serif-display text-xl font-medium tracking-[-0.02em]">
              Channel92
            </span>
          </div>
          <ThemeToggle />
        </div>

        <div className="flex items-center justify-between px-5 pt-5 pb-2">
          <span className="text-xs font-semibold text-[var(--ink-muted)]">
            Universes
          </span>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--surface-subtle)]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            New
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4" aria-label="Channels">
          {channels.map((ch) => {
            const active = viewMode === "planet" && ch.id === activeChannelId;
            return (
              <div
                key={ch.id}
                className={`group flex items-center justify-between rounded-md px-2.5 py-2 text-sm transition ${
                  active
                    ? "bg-[var(--surface-subtle)] font-medium text-[var(--ink)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]/60 hover:text-[var(--ink)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveChannelId(ch.id);
                    setViewMode("planet");
                  }}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span
                    className={`font-mono-data text-[11px] ${
                      active ? "font-semibold text-[var(--accent)]" : "text-[var(--ink-muted)]"
                    }`}
                  >
                    {String(ch.channelNumber).padStart(2, "0")}
                  </span>
                  <span className="truncate">{ch.name}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${ch.name}`}
                  onClick={() => void handleDeleteChannel(ch.id)}
                  className="opacity-0 transition group-hover:opacity-100 text-[var(--ink-muted)] hover:text-[var(--danger)]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            );
          })}

          {channels.length === 0 && (
            <p className="px-2.5 py-3 text-xs leading-relaxed text-[var(--ink-muted)]">
              No channels yet. Select <strong>New</strong> to spin up your first universe.
            </p>
          )}
        </nav>

        <div className="space-y-1 border-t border-[var(--rule)] px-3 py-3">
          <button
            type="button"
            onClick={() => setViewMode("saved")}
            className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium transition ${
              viewMode === "saved"
                ? "bg-[var(--surface-subtle)] text-[var(--ink)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]/60 hover:text-[var(--ink)]"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" strokeWidth={1.75} />
            Saved archive
          </button>
          <div className="flex items-center justify-between px-2.5 pt-1 text-xs text-[var(--ink-muted)]">
            <span className="truncate">{userEmail}</span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="rounded p-1 transition hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </aside>

      {/* Center Stage: Pure Planet Switcher + Chameleon World */}
      <main className="flex min-w-0 flex-col">
        {showCreate && (
          <form
            onSubmit={handleCreateChannel}
            className="border-b border-[var(--rule-strong)] bg-[var(--surface)] px-6 py-6 sm:px-10"
          >
            <div className="mx-auto max-w-3xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-display text-xl font-medium text-[var(--ink)]">
                  Create a new channel universe
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  Cancel
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="c92-new-name"
                    className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Channel name
                  </label>
                  <input
                    id="c92-new-name"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Roman Urban Logistics"
                    className="w-full rounded-md border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink)] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="c92-new-interests"
                    className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Topics (comma-separated)
                  </label>
                  <input
                    id="c92-new-interests"
                    type="text"
                    required
                    value={newInterests}
                    onChange={(e) => setNewInterests(e.target.value)}
                    placeholder="amphorae, Ostia, grain supply, Juvenal"
                    className="w-full rounded-md border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink)] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {ALL_CONTENT_FORMATS.map((fmt) => {
                    const active = newFormats.includes(fmt);
                    return (
                      <label
                        key={fmt}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--ink-secondary)]"
                      >
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() =>
                            setNewFormats((prev) =>
                              prev.includes(fmt)
                                ? prev.length > 1
                                  ? prev.filter((f) => f !== fmt)
                                  : prev
                                : [...prev, fmt]
                            )
                          }
                          className="accent-[var(--accent)]"
                        />
                        <span>{formatTheme[fmt].label}</span>
                      </label>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  disabled={creatingChannel}
                  className="rounded-md bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  {creatingChannel ? "Launching universe..." : "Launch channel"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Top Planet Switcher Bar */}
        {viewMode === "planet" && activeChannel && (
          <nav
            aria-label="Channel planets"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] bg-[var(--surface)] px-5 py-0 sm:px-8"
          >
            <div className="flex items-center gap-1" role="tablist">
              {availablePlanets.map((planet) => {
                const active = activePlanet === planet.id;
                return (
                  <button
                    key={planet.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActivePlanet(planet.id)}
                    className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3.5 py-3 text-xs font-semibold transition ${
                      active
                        ? "text-[var(--ink)]"
                        : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                    style={
                      active
                        ? { borderBottomColor: planet.accentVar }
                        : undefined
                    }
                  >
                    <span
                      className="font-mono-data text-[11px]"
                      style={{ color: active ? planet.accentVar : undefined }}
                    >
                      {planet.glyph}
                    </span>
                    <span>{planet.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="hidden font-mono-data text-[11px] text-[var(--ink-muted)] sm:inline">
              CH {String(activeChannel.channelNumber).padStart(2, "0")} · {activeChannel.name}
            </span>
          </nav>
        )}

        {error && (
          <div
            role="alert"
            className="border-b border-[var(--danger-border)] bg-[var(--danger-bg)] px-6 py-2.5 text-xs text-[var(--danger)]"
          >
            {error}
          </div>
        )}

        {/* Planet Viewport or Saved Archive */}
        <div className="flex-1">
          {viewMode === "saved" ? (
            <div className="mx-auto max-w-[740px] px-6 py-8 sm:px-10">
              <h1 className="font-serif-display border-b border-[var(--rule)] pb-4 text-3xl font-medium text-[var(--ink)]">
                Saved archive
              </h1>
              {savedItems.length === 0 ? (
                <p className="py-16 text-center text-sm text-[var(--ink-muted)]">
                  Bookmark standout posts from any planet to keep them here.
                </p>
              ) : (
                savedItems.map((item) => (
                  <FeedCard
                    key={item.id}
                    item={item}
                    onBookmark={(id) => void handleBookmark(id)}
                    onFeedback={(id, signal) => void api.sendFeedback(id, signal)}
                    onExpand={handleExpandItem}
                    onRemix={handleRemixItem}
                    exportUrl={api.getExportUrl(item.id, "md")}
                  />
                ))
              )}
            </div>
          ) : !planetProps ? (
            <div className="flex h-full min-h-[60vh] flex-col items-center justify-center px-6 text-center">
              <h1 className="font-serif-display text-3xl font-medium text-[var(--ink)]">
                Build your first universe
              </h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
                Each channel spawns four distinct worlds—a Reddit forum, a 4chan board, an X
                timeline, and an independent magazine—built around your interests and books.
              </p>
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="mt-6 rounded-md bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                Create a channel
              </button>
            </div>
          ) : activePlanet === "reddit" ? (
            <RedditPlanet {...planetProps} />
          ) : activePlanet === "chan" ? (
            <ChanPlanet {...planetProps} />
          ) : activePlanet === "tweet" ? (
            <TweetPlanet {...planetProps} />
          ) : (
            <BlogPlanet {...planetProps} />
          )}
        </div>
      </main>

      {/* Right Rail: Quiet Universe Physics & Sources Inspector */}
      <aside className="hidden border-l border-[var(--rule)] bg-[var(--surface)] lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
        {activeChannel ? (
          <div className="divide-y divide-[var(--rule)]">
            <section className="space-y-4 p-5">
              <h2 className="text-xs font-semibold text-[var(--ink)]">
                Universe physics
              </h2>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="tuner-friction" className="text-[var(--ink-secondary)]">
                    Debate friction
                  </label>
                  <span className="font-mono-data text-[var(--ink)]">
                    {activeChannel.vibeConfig.friction}
                  </span>
                </div>
                <input
                  id="tuner-friction"
                  type="range"
                  min={0}
                  max={100}
                  value={activeChannel.vibeConfig.friction}
                  onChange={(e) =>
                    void handleTuneVibe("friction", Number(e.target.value))
                  }
                  className="c92-slider"
                />
                <div className="flex justify-between text-[11px] text-[var(--ink-muted)]">
                  <span>Consensus</span>
                  <span>Contrarian</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="tuner-tone" className="text-[var(--ink-secondary)]">
                    Tone
                  </label>
                  <span className="font-mono-data text-[var(--ink)]">
                    {activeChannel.vibeConfig.tone}
                  </span>
                </div>
                <input
                  id="tuner-tone"
                  type="range"
                  min={0}
                  max={100}
                  value={activeChannel.vibeConfig.tone}
                  onChange={(e) =>
                    void handleTuneVibe("tone", Number(e.target.value))
                  }
                  className="c92-slider"
                />
                <div className="flex justify-between text-[11px] text-[var(--ink-muted)]">
                  <span>Analytical</span>
                  <span>Irreverent</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="tuner-depth" className="text-[var(--ink-secondary)]">
                    Depth
                  </label>
                  <span className="font-mono-data text-[var(--ink)]">
                    {activeChannel.vibeConfig.depth}
                  </span>
                </div>
                <input
                  id="tuner-depth"
                  type="range"
                  min={0}
                  max={100}
                  value={activeChannel.vibeConfig.depth}
                  onChange={(e) =>
                    void handleTuneVibe("depth", Number(e.target.value))
                  }
                  className="c92-slider"
                />
                <div className="flex justify-between text-[11px] text-[var(--ink-muted)]">
                  <span>Quick bites</span>
                  <span>Deep dives</span>
                </div>
              </div>
            </section>

            <section className="space-y-2.5 p-5">
              <label
                htmlFor="c92-nudge"
                className="block text-xs font-semibold text-[var(--ink)]"
              >
                Steer next wave
              </label>
              <textarea
                id="c92-nudge"
                rows={3}
                value={nudgeDraft}
                onChange={(e) => {
                  setNudgeDraft(e.target.value);
                  setNudgeSaved(false);
                }}
                placeholder="Focus on Chapter 3, or debate the economics..."
                className="w-full rounded-md border border-[var(--rule-strong)] bg-[var(--bg)] p-2.5 text-xs leading-relaxed text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleSaveNudge()}
                className="w-full rounded-md border border-[var(--rule-strong)] bg-transparent py-1.5 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--surface-subtle)]"
              >
                {nudgeSaved ? "Nudge saved" : "Save nudge"}
              </button>
            </section>

            <section className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[var(--ink)]">
                  Attached sources
                </h2>
                <span className="font-mono-data text-[11px] text-[var(--ink-muted)]">
                  {channelSources.length}
                </span>
              </div>

              <form onSubmit={handleAddUrlSource} className="flex gap-1.5">
                <input
                  type="url"
                  value={sourceUrlDraft}
                  onChange={(e) => setSourceUrlDraft(e.target.value)}
                  placeholder="Paste article URL..."
                  aria-label="Article URL"
                  className="min-w-0 flex-1 rounded-md border border-[var(--rule-strong)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busySource}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--rule-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--surface-subtle)] disabled:opacity-50"
                >
                  <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Add
                </button>
              </form>

              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-[var(--rule-strong)] py-2 text-xs font-medium text-[var(--ink-secondary)] transition hover:border-[var(--ink)] hover:text-[var(--ink)]">
                <FileUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                {busySource ? "Processing..." : "Upload PDF, EPUB, MD, or TXT"}
                <input
                  type="file"
                  accept=".pdf,.epub,.txt,.md,text/plain,text/markdown,application/pdf"
                  onChange={(e) => void handleUploadFileSource(e)}
                  disabled={busySource}
                  className="hidden"
                />
              </label>

              {sourceStatus && (
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {sourceStatus}
                </p>
              )}

              {channelSources.length > 0 && (
                <ul className="divide-y divide-[var(--rule)] border-t border-[var(--rule)]">
                  {channelSources.map((src) => (
                    <li
                      key={src.id}
                      className="flex items-center justify-between py-2 text-xs"
                    >
                      <span className="truncate text-[var(--ink)]">{src.title}</span>
                      <span className="ml-2 shrink-0 font-mono-data text-[11px] text-[var(--ink-muted)]">
                        {src.chunkCount}c
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : (
          <div className="p-5 text-xs leading-relaxed text-[var(--ink-muted)]">
            Select or create a channel universe to tune debate friction, tone, depth, or attach books and articles.
          </div>
        )}
      </aside>
    </div>
  );
}
