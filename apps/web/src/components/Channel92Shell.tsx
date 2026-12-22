"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  FileUp,
  Link2,
  LogOut,
  Plus,
  Radio,
  RefreshCw,
  Sliders,
  Sparkles,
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

export function Channel92Shell() {
  const api = useMemo(() => createApiClient({ baseUrl: "" }), []);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"feed" | "saved">("feed");
  const [formatFilter, setFormatFilter] = useState<ContentFormat | "all">("all");

  const [items, setItems] = useState<FeedItem[]>([]);
  const [savedItems, setSavedItems] = useState<FeedItem[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create channel drawer state
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newInterests, setNewInterests] = useState("");
  const [newFormats, setNewFormats] = useState<ContentFormat[]>(ALL_CONTENT_FORMATS);
  const [creatingChannel, setCreatingChannel] = useState(false);

  // Right rail live tuner state
  const [nudgeDraft, setNudgeDraft] = useState("");
  const [channelSources, setChannelSources] = useState<Source[]>([]);
  const [sourceUrlDraft, setSourceUrlDraft] = useState("");
  const [sourceStatus, setSourceStatus] = useState<string | null>(null);
  const [busySource, setBusySource] = useState(false);

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) ?? null,
    [channels, activeChannelId]
  );

  const checkSessionAndLoad = useCallback(async () => {
    setCheckingAuth(true);
    try {
      const { data } = await authClient.getSession();
      if (!data?.user) {
        setUserEmail(null);
        return;
      }
      setUserEmail(data.user.email ?? data.user.name ?? "Viewer");
      const res = await api.listChannels();
      setChannels(res.channels);
      if (res.channels[0]) {
        setActiveChannelId((prev) => prev ?? res.channels[0]!.id);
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

  const loadFeed = useCallback(async () => {
    if (!activeChannelId || viewMode !== "feed") return;
    setLoadingFeed(true);
    setError(null);
    try {
      const res = await api.getChannelFeed(activeChannelId, {
        format: formatFilter === "all" ? undefined : formatFilter,
      });
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load feed.");
    } finally {
      setLoadingFeed(false);
    }
  }, [activeChannelId, api, formatFilter, viewMode]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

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
      setChannels((prev) => [...prev, res.channel]);
      setActiveChannelId(res.channel.id);
      setViewMode("feed");
      setNewName("");
      setNewInterests("");
      setShowCreate(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create channel.");
    } finally {
      setCreatingChannel(false);
    }
  };

  const handleGenerateWave = async () => {
    if (!activeChannelId || generating) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await api.generateBatch(activeChannelId, {
        count: 4,
        format: formatFilter === "all" ? undefined : formatFilter,
        nudge: nudgeDraft.trim() || undefined,
      });
      setItems((prev) => [...res.items, ...prev]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Generation failed. Check AI_GATEWAY_API_KEY / Vercel OIDC."
      );
    } finally {
      setGenerating(false);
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
      setError(err instanceof Error ? err.message : "Failed to expand thread.");
    }
  };

  const handleRemixItem = async (id: string, targetFormat: ContentFormat) => {
    setError(null);
    try {
      const res = await api.remixFeedItem(id, targetFormat);
      setItems((prev) => [res.item, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remix thread.");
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
    setSourceStatus("Uploading to Neon Object Storage...");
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
      setSourceStatus("Extracting & chunking source...");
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
      <div className="flex min-h-screen items-center justify-center bg-[#090B10] text-sm text-[#A0AAC2]">
        Tuning Channel92 signal...
      </div>
    );
  }

  if (!userEmail) {
    return <AuthGate onAuthenticated={() => void checkSessionAndLoad()} />;
  }

  const displayedItems = viewMode === "saved" ? savedItems : items;

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#090B10] lg:grid-cols-[270px_minmax(0,1fr)_310px]">
      {/* Left Channel Dial Rail */}
      <aside className="flex flex-col border-b border-[#1B2133] bg-[#0D1018] p-4 lg:border-r lg:border-b-0">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#090B10]">
              <Radio className="h-4 w-4" />
            </div>
            <div>
              <span className="font-bold tracking-tight text-white">Channel92</span>
              <p className="font-mono text-[10px] text-[#6E7891]">BROADCAST v2</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-[#090B10] hover:bg-slate-200"
          >
            <Plus className="h-3.5 w-3.5" /> New
          </button>
        </div>

        <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#6E7891]">
          Your Channels
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto">
          {channels.map((ch) => {
            const active = viewMode === "feed" && ch.id === activeChannelId;
            return (
              <div
                key={ch.id}
                className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition ${
                  active
                    ? "bg-[#181E2E] text-white"
                    : "text-[#A0AAC2] hover:bg-[#131824] hover:text-white"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveChannelId(ch.id);
                    setViewMode("feed");
                  }}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span className="font-mono text-[11px] font-bold text-[#6E7891]">
                    {String(ch.channelNumber).padStart(2, "0")}
                  </span>
                  <span className="truncate font-medium">{ch.name}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${ch.name}`}
                  onClick={() => void handleDeleteChannel(ch.id)}
                  className="opacity-0 transition group-hover:opacity-100 text-[#6E7891] hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}

          {channels.length === 0 && (
            <p className="rounded-xl border border-dashed border-[#252D42] p-3 text-xs text-[#6E7891]">
              No channels yet. Click <strong>New</strong> to spin up your first interest dial.
            </p>
          )}
        </nav>

        <div className="mt-4 space-y-2 border-t border-[#1B2133] pt-4">
          <button
            type="button"
            onClick={() => setViewMode("saved")}
            className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              viewMode === "saved"
                ? "bg-[#181E2E] text-white"
                : "text-[#A0AAC2] hover:bg-[#131824] hover:text-white"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" /> Saved Archive
          </button>
          <div className="flex items-center justify-between px-3 pt-1 text-xs text-[#6E7891]">
            <span className="truncate">{userEmail}</span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="hover:text-white"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Center Broadcast Stream */}
      <main className="mx-auto flex w-full max-w-3xl flex-col px-5 py-6">
        {showCreate && (
          <form
            onSubmit={handleCreateChannel}
            className="mb-6 space-y-4 rounded-2xl border border-[#2D3752] bg-[#111520] p-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                Create a New Channel
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-xs text-[#6E7891] hover:text-white"
              >
                Cancel
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Channel name (e.g. Roman Urban Logistics)"
                className="rounded-lg border border-[#252D42] bg-[#090B10] px-3 py-2 text-sm text-white outline-none focus:border-white"
              />
              <input
                type="text"
                required
                value={newInterests}
                onChange={(e) => setNewInterests(e.target.value)}
                placeholder="Interests, comma-separated"
                className="rounded-lg border border-[#252D42] bg-[#090B10] px-3 py-2 text-sm text-white outline-none focus:border-white"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_CONTENT_FORMATS.map((fmt) => {
                const active = newFormats.includes(fmt);
                const t = formatTheme[fmt];
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() =>
                      setNewFormats((prev) =>
                        prev.includes(fmt)
                          ? prev.length > 1
                            ? prev.filter((f) => f !== fmt)
                            : prev
                          : [...prev, fmt]
                      )
                    }
                    className="rounded-full border px-3 py-1 text-xs font-semibold transition"
                    style={
                      active
                        ? {
                            borderColor: t.accent,
                            backgroundColor: t.bgTint,
                            color: t.accent,
                          }
                        : {
                            borderColor: "#252D42",
                            color: "#6E7891",
                          }
                    }
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <button
              type="submit"
              disabled={creatingChannel}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#090B10] hover:bg-slate-200 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {creatingChannel ? "Launching & Seeding..." : "Launch Channel"}
            </button>
          </form>
        )}

        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {viewMode === "saved"
                ? "Saved Archive"
                : activeChannel
                  ? `CH ${String(activeChannel.channelNumber).padStart(2, "0")} · ${activeChannel.name}`
                  : "Welcome to Channel92"}
            </h1>
            {viewMode === "feed" && activeChannel && (
              <p className="mt-1 text-xs text-[#A0AAC2]">
                {activeChannel.interests.join(" · ")}
              </p>
            )}
          </div>

          {viewMode === "feed" && activeChannel && (
            <button
              type="button"
              onClick={() => void handleGenerateWave()}
              disabled={generating}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#090B10] transition hover:bg-slate-200 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`}
              />
              {generating ? "Generating Wave..." : "Generate Fresh Wave"}
            </button>
          )}
        </header>

        {viewMode === "feed" && activeChannel && (
          <div className="mb-5 flex flex-wrap gap-2">
            {(["all", ...ALL_CONTENT_FORMATS] as const).map((fmt) => {
              const active = formatFilter === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormatFilter(fmt)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? "border-white bg-[#181E2E] text-white"
                      : "border-[#1B2133] bg-[#111520] text-[#8A95B2] hover:text-white"
                  }`}
                >
                  {fmt === "all" ? "All Formats" : formatTheme[fmt].label}
                </button>
              );
            })}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="space-y-4">
          {loadingFeed && displayedItems.length === 0 ? (
            <div className="rounded-2xl border border-[#1B2133] bg-[#111520] p-10 text-center text-sm text-[#A0AAC2]">
              Loading channel broadcast...
            </div>
          ) : displayedItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#252D42] bg-[#111520] p-10 text-center">
              <p className="text-base font-semibold text-white">
                {viewMode === "saved"
                  ? "No saved threads yet"
                  : activeChannel
                    ? "Ready to broadcast"
                    : "Create your first channel"}
              </p>
              <p className="mt-1 text-xs text-[#A0AAC2]">
                {viewMode === "saved"
                  ? "Bookmark standout posts from any channel to build your personal archive."
                  : activeChannel
                    ? "Click Generate Fresh Wave to spawn diverse Reddit, 4chan, X, and Blog threads."
                    : "Pick a few topics or books you obsess over and let Channel92 turn them into endless feeds."}
              </p>
            </div>
          ) : (
            displayedItems.map((item) => (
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
      </main>

      {/* Right Channel Tuner Inspector */}
      <aside className="hidden border-l border-[#1B2133] bg-[#0D1018] p-5 lg:block">
        <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6E7891]">
          <Sliders className="h-3.5 w-3.5" /> Live Channel Tuner
        </div>

        {activeChannel ? (
          <div className="space-y-5">
            <div className="space-y-3 rounded-2xl border border-[#1B2133] bg-[#111520] p-4">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#A0AAC2]">Debate Friction</span>
                  <span className="font-mono text-white">
                    {activeChannel.vibeConfig.friction}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={activeChannel.vibeConfig.friction}
                  onChange={(e) =>
                    void handleTuneVibe("friction", Number(e.target.value))
                  }
                  className="w-full accent-white"
                />
                <div className="flex justify-between text-[10px] text-[#6E7891]">
                  <span>Cozy</span>
                  <span>Spicy Contrarian</span>
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#A0AAC2]">Tone</span>
                  <span className="font-mono text-white">
                    {activeChannel.vibeConfig.tone}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={activeChannel.vibeConfig.tone}
                  onChange={(e) =>
                    void handleTuneVibe("tone", Number(e.target.value))
                  }
                  className="w-full accent-white"
                />
                <div className="flex justify-between text-[10px] text-[#6E7891]">
                  <span>Analytical</span>
                  <span>Playful / Shitpost</span>
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[#A0AAC2]">Depth</span>
                  <span className="font-mono text-white">
                    {activeChannel.vibeConfig.depth}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={activeChannel.vibeConfig.depth}
                  onChange={(e) =>
                    void handleTuneVibe("depth", Number(e.target.value))
                  }
                  className="w-full accent-white"
                />
                <div className="flex justify-between text-[10px] text-[#6E7891]">
                  <span>Quick Bites</span>
                  <span>Deep Dives</span>
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-[#1B2133] bg-[#111520] p-4">
              <label className="block text-xs font-semibold text-white">
                Steer Next Wave (Optional Nudge)
              </label>
              <textarea
                rows={3}
                value={nudgeDraft}
                onChange={(e) => setNudgeDraft(e.target.value)}
                placeholder="e.g. Focus on acoustic design, or argue over Chapter 3's ending"
                className="w-full rounded-lg border border-[#252D42] bg-[#090B10] p-2.5 text-xs text-white outline-none focus:border-white"
              />
              <button
                type="button"
                onClick={() => void handleSaveNudge()}
                className="w-full rounded-lg bg-[#181E2E] py-2 text-xs font-semibold text-white hover:bg-[#222B42]"
              >
                Save Channel Nudge
              </button>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#1B2133] bg-[#111520] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">
                  Attached Sources
                </span>
                <span className="font-mono text-[10px] text-[#6E7891]">
                  {channelSources.length}
                </span>
              </div>

              <form onSubmit={handleAddUrlSource} className="flex gap-1.5">
                <input
                  type="url"
                  value={sourceUrlDraft}
                  onChange={(e) => setSourceUrlDraft(e.target.value)}
                  placeholder="Paste article URL..."
                  className="min-w-0 flex-1 rounded-lg border border-[#252D42] bg-[#090B10] px-2.5 py-1.5 text-xs text-white outline-none focus:border-white"
                />
                <button
                  type="submit"
                  disabled={busySource}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#181E2E] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#222B42] disabled:opacity-50"
                >
                  <Link2 className="h-3.5 w-3.5" /> Add
                </button>
              </form>

              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#252D42] py-2 text-xs font-medium text-[#A0AAC2] hover:border-white hover:text-white">
                <FileUp className="h-3.5 w-3.5" />
                {busySource ? "Processing..." : "Upload PDF / EPUB / MD / TXT"}
                <input
                  type="file"
                  accept=".pdf,.epub,.txt,.md,text/plain,text/markdown,application/pdf"
                  onChange={(e) => void handleUploadFileSource(e)}
                  disabled={busySource}
                  className="hidden"
                />
              </label>

              {sourceStatus && (
                <p className="text-[11px] text-[#A0AAC2]">{sourceStatus}</p>
              )}

              {channelSources.length > 0 && (
                <ul className="space-y-1.5">
                  {channelSources.map((src) => (
                    <li
                      key={src.id}
                      className="flex items-center justify-between rounded-lg bg-[#090B10] px-2.5 py-1.5 text-xs"
                    >
                      <span className="truncate text-[#D8DFEE]">{src.title}</span>
                      <span className="ml-2 shrink-0 font-mono text-[10px] text-[#6E7891]">
                        {src.chunkCount}c
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#6E7891]">
            Select or create a channel to tune debate friction, tone, depth, and live nudges.
          </p>
        )}
      </aside>
    </div>
  );
}
