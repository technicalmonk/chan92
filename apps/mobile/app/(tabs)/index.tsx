import React, { useCallback, useEffect, useState } from "react";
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

export default function WatchScreen() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [formatFilter, setFormatFilter] = useState<ContentFormat | "all">("all");
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadChannels = useCallback(async () => {
    try {
      setError(null);
      const res = await mobileApi.listChannels();
      setChannels(res.channels);
      if (res.channels[0] && !activeChannelId) {
        setActiveChannelId(res.channels[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connect to Channel92 API to watch feeds.");
    } finally {
      setLoading(false);
    }
  }, [activeChannelId]);

  const loadFeed = useCallback(async () => {
    if (!activeChannelId) return;
    setLoading(true);
    try {
      setError(null);
      const res = await mobileApi.getChannelFeed(activeChannelId, {
        format: formatFilter === "all" ? undefined : formatFilter,
      });
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load channel feed.");
    } finally {
      setLoading(false);
    }
  }, [activeChannelId, formatFilter]);

  useEffect(() => {
    void loadChannels();
  }, [loadChannels]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  const handleGenerateMore = async () => {
    if (!activeChannelId || generating) return;
    setGenerating(true);
    try {
      const res = await mobileApi.generateBatch(activeChannelId, {
        count: 4,
        format: formatFilter === "all" ? undefined : formatFilter,
      });
      setItems((prev) => [...res.items, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate content.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <View style={styles.container}>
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
                CH {String(ch.channelNumber).padStart(2, "0")}
              </Text>
              <Text style={[styles.channelName, active && styles.channelTextActive]}>
                {ch.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterStrip}
      >
        {(["all", ...ALL_CONTENT_FORMATS] as const).map((fmt) => {
          const active = formatFilter === fmt;
          const label = fmt === "all" ? "All Formats" : formatTheme[fmt].label;
          return (
            <Pressable
              key={fmt}
              onPress={() => setFormatFilter(fmt)}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {error ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Channel92 Signal Offline</Text>
          <Text style={styles.emptySubtitle}>{error}</Text>
          <Pressable style={styles.primaryBtn} onPress={() => void loadChannels()}>
            <Text style={styles.primaryBtnText}>Retry Signal</Text>
          </Pressable>
        </View>
      ) : loading && items.length === 0 ? (
        <View style={styles.emptyState}>
          <ActivityIndicator color={palette.accentStrong} />
          <Text style={styles.emptySubtitle}>Tuning channel...</Text>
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
                style={styles.generateBtn}
                onPress={() => void handleGenerateMore()}
                disabled={generating}
              >
                <Text style={styles.generateBtnText}>
                  {generating ? "Generating Fresh Wave..." : "+ Generate Fresh Wave"}
                </Text>
              </Pressable>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No broadcasts yet</Text>
              <Text style={styles.emptySubtitle}>
                Create a channel in the Channels tab or generate a fresh wave.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg },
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
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  channelPillActive: {
    backgroundColor: palette.accentStrong,
    borderColor: palette.accentStrong,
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
  filterStrip: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  filterPill: {
    backgroundColor: palette.surface,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
  },
  filterPillActive: {
    borderColor: palette.accentStrong,
    backgroundColor: palette.surfaceElevated,
  },
  filterText: { color: palette.textMuted, fontSize: 12, fontWeight: "600" },
  filterTextActive: { color: palette.text },
  feedList: { padding: spacing.lg, paddingTop: spacing.sm },
  generateBtn: {
    backgroundColor: palette.surfaceElevated,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.md,
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: spacing.md,
  },
  generateBtnText: { color: palette.text, fontWeight: "700", fontSize: 13 },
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
    borderRadius: radii.pill,
  },
  primaryBtnText: { color: palette.bg, fontWeight: "700" },
});
