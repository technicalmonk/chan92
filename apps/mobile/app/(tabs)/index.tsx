import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { Channel, ContentFormat, FeedItem } from "@channel92/shared";
import { ALL_CONTENT_FORMATS } from "@channel92/shared";
import { formatTheme, palette, radii, spacing } from "@channel92/ui-tokens";
import { FeedCard } from "@/components/FeedCard";
import { mobileApi } from "@/lib/api";

const PLANET_SURFACE: Record<ContentFormat, { bg: string; accent: string; glyph: string }> = {
  reddit: { bg: "#0B1416", accent: "#FF5414", glyph: "r/" },
  chan: { bg: "#1D1F21", accent: "#B5BD68", glyph: "/" },
  tweet: { bg: "#000000", accent: "#1D9BF0", glyph: "@" },
  blog: { bg: "#141311", accent: "#E3A94B", glyph: "§" },
};

export default function WatchScreen() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [activePlanet, setActivePlanet] = useState<ContentFormat>("reddit");
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoSeededRef = useRef<Set<string>>(new Set());

  const planetStyle = PLANET_SURFACE[activePlanet];

  const loadChannels = useCallback(async () => {
    try {
      setError(null);
      const res = await mobileApi.listChannels();
      setChannels(res.channels);
      if (res.channels[0] && !activeChannelId) {
        setActiveChannelId(res.channels[0].id);
        setActivePlanet(res.channels[0].enabledFormats[0] ?? "reddit");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Connect to Channel92 API to watch feeds."
      );
    } finally {
      setLoading(false);
    }
  }, [activeChannelId]);

  const handleGenerateMore = useCallback(
    async (channelId: string, planet: ContentFormat) => {
      setGenerating(true);
      try {
        const res = await mobileApi.generateBatch(channelId, {
          count: planet === "blog" ? 3 : 4,
          format: planet,
        });
        setItems((prev) => {
          const seen = new Set(prev.map((i) => i.id));
          return [...res.items.filter((i) => !seen.has(i.id)), ...prev];
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to generate content.");
      } finally {
        setGenerating(false);
      }
    },
    []
  );

  const loadFeed = useCallback(async () => {
    if (!activeChannelId) return;
    setLoading(true);
    try {
      setError(null);
      const res = await mobileApi.getChannelFeed(activeChannelId, {
        format: activePlanet,
        limit: 20,
      });
      setItems(res.items);

      const key = `${activeChannelId}:${activePlanet}`;
      if (res.items.length === 0 && !autoSeededRef.current.has(key)) {
        autoSeededRef.current.add(key);
        void handleGenerateMore(activeChannelId, activePlanet);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load planet feed.");
    } finally {
      setLoading(false);
    }
  }, [activeChannelId, activePlanet, handleGenerateMore]);

  useEffect(() => {
    void loadChannels();
  }, [loadChannels]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  return (
    <View style={[styles.container, { backgroundColor: planetStyle.bg }]}>
      {/* Universe (Channel) Dial Strip */}
      <View style={styles.topBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.channelStrip}
        >
          {channels.map((ch) => {
            const active = ch.id === activeChannelId;
            return (
              <Pressable
                key={ch.id}
                onPress={() => setActiveChannelId(ch.id)}
                style={[styles.channelPill, active && styles.channelPillActive]}
              >
                <Text style={[styles.channelNumber, active && styles.channelTextActive]}>
                  {String(ch.channelNumber).padStart(2, "0")}
                </Text>
                <Text style={[styles.channelName, active && styles.channelTextActive]}>
                  {ch.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Pure Planet Tabs */}
        <View style={styles.planetTabs}>
          {ALL_CONTENT_FORMATS.map((fmt) => {
            const active = activePlanet === fmt;
            const cfg = PLANET_SURFACE[fmt];
            return (
              <Pressable
                key={fmt}
                onPress={() => setActivePlanet(fmt)}
                style={[
                  styles.planetTab,
                  active && { borderBottomColor: cfg.accent },
                ]}
              >
                <Text
                  style={[
                    styles.planetGlyph,
                    { color: active ? cfg.accent : palette.textSubtle },
                  ]}
                >
                  {cfg.glyph}
                </Text>
                <Text
                  style={[
                    styles.planetLabel,
                    active && { color: palette.text, fontWeight: "700" },
                  ]}
                >
                  {formatTheme[fmt].label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {error ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Signal Offline</Text>
          <Text style={styles.emptySubtitle}>{error}</Text>
          <Pressable style={styles.primaryBtn} onPress={() => void loadChannels()}>
            <Text style={styles.primaryBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : loading && items.length === 0 ? (
        <View style={styles.emptyState}>
          <ActivityIndicator color={planetStyle.accent} />
          <Text style={styles.emptySubtitle}>
            Entering {formatTheme[activePlanet].label} planet...
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.feedList}
          renderItem={({ item }) => (
            <FeedCard
              item={item}
              onBookmark={async (id) => {
                const res = await mobileApi.toggleBookmark(id);
                setItems((prev) =>
                  prev.map((it) =>
                    it.id === id ? { ...it, isBookmarked: res.bookmarked } : it
                  )
                );
              }}
              onFeedback={async (id, signal) => {
                await mobileApi.sendFeedback(id, signal);
              }}
            />
          )}
          ListHeaderComponent={
            activeChannelId ? (
              <Pressable
                style={[styles.generateBtn, { borderColor: planetStyle.accent }]}
                onPress={() => void handleGenerateMore(activeChannelId, activePlanet)}
                disabled={generating}
              >
                <Text style={[styles.generateBtnText, { color: planetStyle.accent }]}>
                  {generating
                    ? `Populating ${formatTheme[activePlanet].label}...`
                    : `+ New ${formatTheme[activePlanet].label} Wave`}
                </Text>
              </Pressable>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>
                {generating ? "Populating planet..." : "Quiet planet"}
              </Text>
              <Text style={styles.emptySubtitle}>
                {generating
                  ? "Generating fresh contrasting voices for this world..."
                  : "Create a channel in the Channels tab or tap above to populate."}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    backgroundColor: palette.surface,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  channelStrip: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  channelPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: palette.surfaceElevated,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  channelPillActive: {
    backgroundColor: palette.accentStrong,
  },
  channelNumber: {
    color: palette.textSubtle,
    fontSize: 11,
    fontWeight: "700",
  },
  channelName: {
    color: palette.text,
    fontSize: 13,
    fontWeight: "600",
  },
  channelTextActive: {
    color: palette.bg,
  },
  planetTabs: {
    flexDirection: "row",
    paddingHorizontal: spacing.sm,
  },
  planetTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  planetGlyph: {
    fontSize: 11,
    fontWeight: "700",
  },
  planetLabel: {
    color: palette.textSubtle,
    fontSize: 12,
    fontWeight: "600",
  },
  feedList: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  generateBtn: {
    marginTop: spacing.md,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingVertical: 11,
    alignItems: "center",
  },
  generateBtnText: { fontWeight: "700", fontSize: 13 },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xxl,
    gap: spacing.sm,
  },
  emptyTitle: { color: palette.text, fontSize: 18, fontWeight: "700" },
  emptySubtitle: { color: palette.textMuted, fontSize: 14, textAlign: "center" },
  primaryBtn: {
    marginTop: spacing.sm,
    backgroundColor: palette.accentStrong,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radii.md,
  },
  primaryBtnText: { color: palette.bg, fontWeight: "700" },
});
