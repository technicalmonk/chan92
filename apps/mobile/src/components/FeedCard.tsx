import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import type { FeedItem } from "@channel92/shared";
import { formatTheme, palette, radii, spacing } from "@channel92/ui-tokens";

interface FeedCardProps {
  item: FeedItem;
  onBookmark?: (id: string) => void;
  onFeedback?: (id: string, signal: "more_like_this" | "less_like_this") => void;
}

export function FeedCard({ item, onBookmark, onFeedback }: FeedCardProps) {
  const [expanded, setExpanded] = useState(false);
  const theme = formatTheme[item.format];
  const { payload } = item;

  return (
    <View style={[styles.card, { borderLeftColor: theme.accent }]}>
      <View style={styles.headerRow}>
        <View style={[styles.badge, { backgroundColor: theme.bgTint, borderColor: theme.borderTint }]}>
          <Text style={[styles.badgeText, { color: theme.accent }]}>
            {theme.label.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.metaText} numberOfLines={1}>
          {item.archetype} · {item.modelUsed.split("/")[1] ?? item.modelUsed}
        </Text>
      </View>

      {payload.format === "reddit" && (
        <View style={styles.bodyBlock}>
          <Text style={styles.subMeta}>
            {payload.subreddit} · u/{payload.author} · {payload.postedAgo} · ▲ {payload.upvotes}
          </Text>
          <Text style={styles.title}>{payload.title}</Text>
          <Text style={styles.body} numberOfLines={expanded ? undefined : 4}>
            {payload.body}
          </Text>
          {payload.comments.slice(0, expanded ? payload.comments.length : 2).map((c) => (
            <View key={c.id} style={styles.commentBox}>
              <Text style={styles.commentAuthor}>
                u/{c.author} · ▲ {c.upvotes}
              </Text>
              <Text style={styles.commentText}>{c.body}</Text>
              {expanded &&
                c.replies.map((r) => (
                  <View key={r.id} style={styles.nestedReply}>
                    <Text style={styles.commentAuthor}>
                      u/{r.author} · ▲ {r.upvotes}
                    </Text>
                    <Text style={styles.commentText}>{r.body}</Text>
                  </View>
                ))}
            </View>
          ))}
        </View>
      )}

      {payload.format === "chan" && (
        <View style={styles.bodyBlock}>
          <Text style={styles.subMeta}>
            {payload.board} · No.{payload.op.postNo} · {payload.op.timestamp}
          </Text>
          <Text style={styles.title}>{payload.subject}</Text>
          {payload.op.greentext.map((line, idx) => (
            <Text key={idx} style={styles.greentext}>
              {line.startsWith(">") ? line : `>${line}`}
            </Text>
          ))}
          <Text style={styles.body}>{payload.op.body}</Text>
          {payload.replies.slice(0, expanded ? payload.replies.length : 3).map((r) => (
            <View key={r.postNo} style={styles.commentBox}>
              <Text style={styles.commentAuthor}>
                {r.author} No.{r.postNo}
              </Text>
              {r.quotes.length > 0 && (
                <Text style={styles.quoteLink}>
                  {r.quotes.map((q) => `>>${q}`).join(" ")}
                </Text>
              )}
              {r.greentext.map((g, i) => (
                <Text key={i} style={styles.greentext}>
                  {g.startsWith(">") ? g : `>${g}`}
                </Text>
              ))}
              <Text style={styles.commentText}>{r.body}</Text>
            </View>
          ))}
        </View>
      )}

      {payload.format === "tweet" && (
        <View style={styles.bodyBlock}>
          <Text style={styles.subMeta}>#{payload.topicTag}</Text>
          {payload.mainThread.map((t) => (
            <View key={t.id} style={styles.tweetItem}>
              <Text style={styles.commentAuthor}>
                {t.displayName} @{t.handle} · {t.postedAgo}
              </Text>
              <Text style={styles.body}>{t.body}</Text>
              <Text style={styles.subMeta}>
                ♥ {t.likes} · ↻ {t.reposts} · 💬 {t.repliesCount}
              </Text>
            </View>
          ))}
          {payload.replies.slice(0, expanded ? payload.replies.length : 2).map((r) => (
            <View key={r.id} style={styles.commentBox}>
              <Text style={styles.commentAuthor}>
                {r.isQuoteTweet ? "QT · " : ""}
                {r.displayName} @{r.handle}
              </Text>
              <Text style={styles.commentText}>{r.body}</Text>
            </View>
          ))}
        </View>
      )}

      {payload.format === "blog" && (
        <View style={styles.bodyBlock}>
          <Text style={styles.subMeta}>
            {payload.publication} · {payload.authorName} · {payload.readTimeMin} min read
          </Text>
          <Text style={styles.title}>{payload.title}</Text>
          <Text style={styles.subtitle}>{payload.subtitle}</Text>
          <Text style={styles.pullQuote}>“{payload.pullQuote}”</Text>
          {expanded &&
            payload.sections.map((sec, idx) => (
              <View key={idx} style={styles.blogSection}>
                <Text style={styles.sectionHeading}>{sec.heading}</Text>
                <Text style={styles.body}>{sec.body}</Text>
              </View>
            ))}
          {expanded &&
            payload.comments.map((c) => (
              <View key={c.id} style={styles.commentBox}>
                <Text style={styles.commentAuthor}>
                  {c.author} · {c.postedAgo}
                </Text>
                <Text style={styles.commentText}>{c.body}</Text>
              </View>
            ))}
        </View>
      )}

      <View style={styles.footerRow}>
        <View style={styles.footerRight}>
          <Pressable onPress={() => setExpanded((v) => !v)} style={styles.actionBtn}>
            <Text style={styles.actionText}>{expanded ? "Collapse" : "Preview"}</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/thread/[id]",
                params: { id: item.id, data: JSON.stringify(item) },
              })
            }
            style={styles.actionBtn}
          >
            <Text style={styles.actionText}>Full Reader</Text>
          </Pressable>
        </View>
        <View style={styles.footerRight}>
          <Pressable
            onPress={() => onFeedback?.(item.id, "more_like_this")}
            style={styles.actionBtn}
          >
            <Text style={styles.actionText}>More</Text>
          </Pressable>
          <Pressable
            onPress={() => onFeedback?.(item.id, "less_like_this")}
            style={styles.actionBtn}
          >
            <Text style={styles.actionText}>Less</Text>
          </Pressable>
          <Pressable onPress={() => onBookmark?.(item.id)} style={styles.actionBtn}>
            <Text style={styles.actionText}>{item.isBookmarked ? "Saved" : "Save"}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.border,
    borderLeftWidth: 4,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  badge: {
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  metaText: {
    color: palette.textSubtle,
    fontSize: 11,
    flexShrink: 1,
  },
  bodyBlock: {
    gap: spacing.sm,
  },
  subMeta: {
    color: palette.textMuted,
    fontSize: 12,
  },
  title: {
    color: palette.text,
    fontSize: 17,
    fontWeight: "700",
    lineHeight: 23,
  },
  subtitle: {
    color: palette.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  body: {
    color: palette.text,
    fontSize: 14,
    lineHeight: 21,
  },
  pullQuote: {
    color: "#FBBF24",
    fontSize: 14,
    fontStyle: "italic",
    borderLeftWidth: 2,
    borderLeftColor: "#F59E0B",
    paddingLeft: spacing.md,
  },
  greentext: {
    color: "#78D66B",
    fontSize: 13,
    lineHeight: 19,
  },
  quoteLink: {
    color: "#FF7B54",
    fontSize: 12,
    fontWeight: "600",
  },
  commentBox: {
    backgroundColor: palette.surfaceElevated,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 4,
  },
  nestedReply: {
    marginTop: spacing.sm,
    paddingLeft: spacing.md,
    borderLeftWidth: 2,
    borderLeftColor: palette.border,
    gap: 2,
  },
  commentAuthor: {
    color: palette.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  commentText: {
    color: palette.text,
    fontSize: 13,
    lineHeight: 19,
  },
  tweetItem: {
    gap: 4,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: palette.borderSubtle,
  },
  blogSection: {
    gap: 4,
    marginTop: spacing.sm,
  },
  sectionHeading: {
    color: palette.text,
    fontSize: 15,
    fontWeight: "700",
  },
  footerRow: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.borderSubtle,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerRight: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  actionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: palette.surfaceElevated,
  },
  actionText: {
    color: palette.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
});
