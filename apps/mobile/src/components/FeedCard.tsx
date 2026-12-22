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
    <View style={styles.item}>
      {payload.format === "reddit" && (
        <View style={styles.bodyBlock}>
          <Text style={styles.subMeta}>
            <Text style={{ color: theme.accentDark, fontWeight: "700" }}>
              {payload.subreddit}
            </Text>
            {" · u/"}
            {payload.author}
            {" · "}
            {payload.postedAgo}
            {" · "}
            {payload.upvotes} pts
          </Text>
          <Text style={styles.title}>{payload.title}</Text>
          <Text style={styles.body} numberOfLines={expanded ? undefined : 4}>
            {payload.body}
          </Text>
          <View style={styles.threadTree}>
            {payload.comments.slice(0, expanded ? payload.comments.length : 2).map((c) => (
              <View key={c.id} style={styles.commentNode}>
                <Text style={styles.commentAuthor}>
                  u/{c.author} · {c.stance} · {c.upvotes} pts
                </Text>
                <Text style={styles.commentText}>{c.body}</Text>
                {expanded &&
                  c.replies.map((r) => (
                    <View key={r.id} style={styles.nestedReply}>
                      <Text style={styles.commentAuthor}>
                        u/{r.author} · {r.stance}
                      </Text>
                      <Text style={styles.commentText}>{r.body}</Text>
                    </View>
                  ))}
              </View>
            ))}
          </View>
        </View>
      )}

      {payload.format === "chan" && (
        <View style={[styles.bodyBlock, styles.chanBlock]}>
          <Text style={styles.subMeta}>
            <Text style={{ color: theme.accentDark, fontWeight: "700" }}>
              {payload.board}
            </Text>
            {" · "}
            {payload.op.author}
            {" · No."}
            {payload.op.postNo}
          </Text>
          <Text style={styles.title}>{payload.subject}</Text>
          {payload.op.greentext.map((line, idx) => (
            <Text key={idx} style={styles.greentext}>
              {line.startsWith(">") ? line : `>${line}`}
            </Text>
          ))}
          <Text style={styles.body}>{payload.op.body}</Text>
          {payload.replies.slice(0, expanded ? payload.replies.length : 3).map((r) => (
            <View key={r.postNo} style={styles.chanReply}>
              <Text style={styles.commentAuthor}>
                {r.author} No.{r.postNo} · {r.stance}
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
          <Text style={[styles.subMeta, { color: theme.accentDark }]}>
            #{payload.topicTag}
          </Text>
          {payload.mainThread.map((t) => (
            <View key={t.id} style={styles.tweetItem}>
              <Text style={styles.commentAuthor}>
                {t.displayName} @{t.handle} · {t.postedAgo}
              </Text>
              <Text style={styles.body}>{t.body}</Text>
              <Text style={styles.subMeta}>
                {t.repliesCount} replies · {t.reposts} reposts · {t.likes} likes
              </Text>
            </View>
          ))}
          <View style={styles.threadTree}>
            {payload.replies.slice(0, expanded ? payload.replies.length : 2).map((r) => (
              <View key={r.id} style={styles.commentNode}>
                <Text style={styles.commentAuthor}>
                  {r.isQuoteTweet ? "QT · " : ""}
                  {r.displayName} @{r.handle} · {r.stance}
                </Text>
                <Text style={styles.commentText}>{r.body}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {payload.format === "blog" && (
        <View style={styles.bodyBlock}>
          <Text style={styles.subMeta}>
            <Text style={{ color: theme.accentDark, fontWeight: "700" }}>
              {payload.publication}
            </Text>
            {" · "}
            {payload.authorName}
            {" · "}
            {payload.readTimeMin} min read
          </Text>
          <Text style={styles.blogTitle}>{payload.title}</Text>
          <Text style={styles.subtitle}>{payload.subtitle}</Text>
          <Text style={styles.pullQuote}>“{payload.pullQuote}”</Text>
          {expanded &&
            payload.sections.map((sec, idx) => (
              <View key={idx} style={styles.blogSection}>
                <Text style={styles.sectionHeading}>{sec.heading}</Text>
                <Text style={styles.body}>{sec.body}</Text>
              </View>
            ))}
          {expanded && (
            <View style={styles.threadTree}>
              {payload.comments.map((c) => (
                <View key={c.id} style={styles.commentNode}>
                  <Text style={styles.commentAuthor}>
                    {c.author} · {c.stance}
                  </Text>
                  <Text style={styles.commentText}>{c.body}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      <View style={styles.footerRow}>
        <View style={styles.footerGroup}>
          <Pressable onPress={() => setExpanded((v) => !v)} style={styles.actionBtn}>
            <Text style={styles.actionTextStrong}>
              {expanded ? "Collapse" : "Preview"}
            </Text>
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
            <Text style={styles.actionText}>Full reader</Text>
          </Pressable>
        </View>
        <View style={styles.footerGroup}>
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
            <Text
              style={[
                styles.actionText,
                item.isBookmarked && { color: palette.accent, fontWeight: "700" },
              ]}
            >
              {item.isBookmarked ? "Saved" : "Save"}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
    paddingVertical: spacing.xl,
  },
  bodyBlock: {
    gap: spacing.sm,
  },
  chanBlock: {
    backgroundColor: "#1A1F18",
    padding: spacing.md,
    borderRadius: radii.sm,
  },
  subMeta: {
    color: palette.textSubtle,
    fontSize: 12,
  },
  title: {
    color: palette.text,
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 24,
  },
  blogTitle: {
    color: palette.text,
    fontSize: 21,
    fontWeight: "600",
    lineHeight: 27,
  },
  subtitle: {
    color: palette.textMuted,
    fontSize: 14,
    fontStyle: "italic",
    lineHeight: 20,
  },
  body: {
    color: palette.textMuted,
    fontSize: 15,
    lineHeight: 23,
  },
  pullQuote: {
    color: palette.text,
    fontSize: 15,
    fontStyle: "italic",
    borderLeftWidth: 2,
    borderLeftColor: palette.accent,
    paddingLeft: spacing.md,
    lineHeight: 22,
  },
  greentext: {
    color: "#76B86C",
    fontSize: 13,
    lineHeight: 19,
  },
  quoteLink: {
    color: palette.accent,
    fontSize: 12,
    fontWeight: "600",
  },
  threadTree: {
    marginTop: spacing.xs,
    borderLeftWidth: 1,
    borderLeftColor: palette.border,
    paddingLeft: spacing.md,
    gap: spacing.md,
  },
  commentNode: {
    gap: 3,
  },
  chanReply: {
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: spacing.sm,
    gap: 3,
  },
  nestedReply: {
    marginTop: spacing.sm,
    paddingLeft: spacing.md,
    borderLeftWidth: 1,
    borderLeftColor: palette.borderSubtle,
    gap: 2,
  },
  commentAuthor: {
    color: palette.text,
    fontSize: 12,
    fontWeight: "600",
  },
  commentText: {
    color: palette.textMuted,
    fontSize: 14,
    lineHeight: 20,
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
    fontSize: 16,
    fontWeight: "700",
  },
  footerRow: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerGroup: {
    flexDirection: "row",
    gap: spacing.md,
  },
  actionBtn: {
    paddingVertical: 4,
  },
  actionTextStrong: {
    color: palette.text,
    fontSize: 12,
    fontWeight: "600",
  },
  actionText: {
    color: palette.textSubtle,
    fontSize: 12,
    fontWeight: "500",
  },
});
