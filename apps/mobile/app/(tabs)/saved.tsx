import React, { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import type { FeedItem } from "@channel92/shared";
import { palette, spacing } from "@channel92/ui-tokens";
import { FeedCard } from "@/components/FeedCard";
import { mobileApi } from "@/lib/api";

export default function SavedScreen() {
  const [items, setItems] = useState<FeedItem[]>([]);

  useEffect(() => {
    void mobileApi
      .listBookmarks()
      .then((res) => setItems(res.items))
      .catch(() => {});
  }, []);

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <FeedCard item={item} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No saved threads yet</Text>
            <Text style={styles.emptySub}>
              Bookmark your favorite simulated threads from any channel to read anytime.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.bg },
  list: { padding: spacing.lg, flexGrow: 1 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.sm },
  emptyTitle: { color: palette.text, fontSize: 18, fontWeight: "700" },
  emptySub: { color: palette.textMuted, fontSize: 14, textAlign: "center" },
});
