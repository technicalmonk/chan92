import React, { type ComponentRef, useMemo, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import type {
  BlogPayload,
  ChanPayload,
  FeedItem,
  RedditPayload,
  TweetPayload,
} from "@channel92/shared";
import { FeedItemPayloadSchema } from "@channel92/shared";
import { formatTheme, palette, radii, spacing } from "@channel92/ui-tokens";

function parseFeedItemParam(rawData: string | string[] | undefined): FeedItem | null {
  const serialized = Array.isArray(rawData) ? rawData[0] : rawData;
  if (!serialized || serialized.trim().length === 0) return null;

  const tryParse = (input: string): unknown => {
    try {
      return JSON.parse(input);
    } catch {
      return null;
    }
  };

  let parsed = tryParse(serialized);
  if (!parsed) {
    try {
      parsed = tryParse(decodeURIComponent(serialized));
    } catch {
      parsed = null;
    }
  }

  if (!parsed || typeof parsed !== "object") return null;
  const candidate = parsed as Partial<FeedItem>;
  if (typeof candidate.id !== "string" || !candidate.payload) return null;

  const payloadCheck = FeedItemPayloadSchema.safeParse(candidate.payload);
  if (!payloadCheck.success) return null;

  return {
    id: candidate.id,
    channelId: typeof candidate.channelId === "string" ? candidate.channelId : "",
    format: payloadCheck.data.format,
    angleTag: typeof candidate.angleTag === "string" ? candidate.angleTag : "",
    archetype: typeof candidate.archetype === "string" ? candidate.archetype : "",
    payload: payloadCheck.data,
    sourceChunkIds: Array.isArray(candidate.sourceChunkIds)
      ? candidate.sourceChunkIds.filter((s): s is string => typeof s === "string")
      : [],
    modelUsed: typeof candidate.modelUsed === "string" ? candidate.modelUsed : "channel92",
    isSeen: Boolean(candidate.isSeen),
    isBookmarked: Boolean(candidate.isBookmarked),
    createdAt: typeof candidate.createdAt === "string" ? candidate.createdAt : "",
  };
}

function getStancePalette(stance: string): {
  bg: string;
  border: string;
  text: string;
} {
  const lower = stance.toLowerCase();
  if (
    lower.includes("contrarian") ||
    lower.includes("skeptic") ||
    lower.includes("critic") ||
    lower.includes("pushback") ||
    lower.includes("hostile") ||
    lower.includes("cynic")
  ) {
    return {
      bg: "rgba(244, 63, 94, 0.14)",
      border: "rgba(244, 63, 94, 0.35)",
      text: "#FB7185",
    };
  }
  if (
    lower.includes("agree") ||
    lower.includes("support") ||
    lower.includes("enthus") ||
    lower.includes("optimis") ||
    lower.includes("hype")
  ) {
    return {
      bg: "rgba(34, 197, 94, 0.14)",
      border: "rgba(34, 197, 94, 0.35)",
      text: "#4ADE80",
    };
  }
  if (
    lower.includes("nuance") ||
    lower.includes("analy") ||
    lower.includes("tech") ||
    lower.includes("data") ||
    lower.includes("pragmat")
  ) {
    return {
      bg: "rgba(56, 189, 248, 0.14)",
      border: "rgba(56, 189, 248, 0.35)",
      text: "#38BDF8",
    };
  }
  return {
    bg: "rgba(245, 158, 11, 0.14)",
    border: "rgba(245, 158, 11, 0.35)",
    text: "#FBBF24",
  };
}

function buildShareText(item: FeedItem): { title: string; message: string } {
  const { payload } = item;

  if (payload.format === "reddit") {
    const commentLines = payload.comments
      .map((c) => {
        const replyLines = c.replies
          .map((r) => `    ↳ u/${r.author} (${r.stance}): ${r.body}`)
          .join("\n");
        return `• u/${c.author} (${c.stance}, ▲ ${c.upvotes}): ${c.body}${
          replyLines ? `\n${replyLines}` : ""
        }`;
      })
      .join("\n\n");

    return {
      title: payload.title,
      message: `${payload.subreddit} · u/${payload.author}\n${payload.title}\n\n${payload.body}${
        commentLines ? `\n\n--- Comments ---\n${commentLines}` : ""
      }\n\nShared from Channel92`,
    };
  }

  if (payload.format === "chan") {
    const opGreen = payload.op.greentext
      .map((g) => (g.startsWith(">") ? g : `>${g}`))
      .join("\n");
    const repliesText = payload.replies
      .map((r) => {
        const quotes = r.quotes.map((q) => `>>${q}`).join(" ");
        const green = r.greentext.map((g) => (g.startsWith(">") ? g : `>${g}`)).join("\n");
        return [
          `${r.author} No.${r.postNo} (${r.timestamp})`,
          quotes,
          green,
          r.body,
        ]
          .filter(Boolean)
          .join("\n");
      })
      .join("\n\n");

    return {
      title: `${payload.board} — ${payload.subject}`,
      message: `${payload.board} · ${payload.subject}\n${payload.op.author} No.${payload.op.postNo}\n${
        opGreen ? `${opGreen}\n` : ""
      }${payload.op.body}${repliesText ? `\n\n--- Replies ---\n${repliesText}` : ""}\n\nShared from Channel92`,
    };
  }

  if (payload.format === "tweet") {
    const main = payload.mainThread
      .map((t, i) => `[${i + 1}/${payload.mainThread.length}] ${t.displayName} (@${t.handle}):\n${t.body}`)
      .join("\n\n");
    const replies = payload.replies
      .map(
        (r) =>
          `${r.isQuoteTweet ? "[QT] " : ""}${r.displayName} (@${r.handle}): ${r.body}`
      )
      .join("\n\n");

    return {
      title: `#${payload.topicTag}`,
      message: `#${payload.topicTag}\n\n${main}${
        replies ? `\n\n--- Replies & Quote Tweets ---\n${replies}` : ""
      }\n\nShared from Channel92`,
    };
  }

  const sections = payload.sections.map((s) => `${s.heading}\n${s.body}`).join("\n\n");
  return {
    title: payload.title,
    message: `${payload.publication} · ${payload.authorName} (${payload.readTimeMin} min read)\n${payload.title}\n${payload.subtitle}\n\n“${payload.pullQuote}”\n\n${sections}\n\nShared from Channel92`,
  };
}

function StancePill({ stance }: { stance: string }) {
  const colors = getStancePalette(stance);
  return (
    <View
      style={[
        styles.stancePill,
        { backgroundColor: colors.bg, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.stancePillText, { color: colors.text }]}>{stance}</Text>
    </View>
  );
}

function RedditThreadView({ payload }: { payload: RedditPayload }) {
  const ratioPct = Math.round(payload.upvoteRatio * 100);
  const totalReplies = payload.comments.reduce(
    (sum, c) => sum + 1 + c.replies.length,
    0
  );

  return (
    <View style={styles.sectionStack}>
      <View style={styles.heroCard}>
        <View style={styles.inlineMetaRow}>
          <Text style={[styles.accentLabel, { color: formatTheme.reddit.accent }]}>
            {payload.subreddit}
          </Text>
          {payload.flair ? (
            <View style={styles.flairPill}>
              <Text style={styles.flairText}>{payload.flair}</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.metaLine}>
          Posted by u/{payload.author} · {payload.postedAgo}
        </Text>

        <Text style={styles.heroTitle}>{payload.title}</Text>
        <Text style={styles.bodyText}>{payload.body}</Text>

        <View style={styles.statsBar}>
          <Text style={styles.statChip}>▲ {payload.upvotes.toLocaleString()}</Text>
          <Text style={styles.statChip}>{ratioPct}% upvoted</Text>
          <Text style={styles.statChip}>{totalReplies} comments</Text>
        </View>
      </View>

      <Text style={styles.sectionDividerLabel}>
        THREAD DISCUSSION ({payload.comments.length} TOP-LEVEL)
      </Text>

      {payload.comments.map((comment) => (
        <View key={comment.id} style={styles.commentCard}>
          <View style={styles.commentHeader}>
            <View style={styles.commentAuthorGroup}>
              <Text style={styles.commentAuthor}>u/{comment.author}</Text>
              {comment.flair ? (
                <View style={styles.flairPillSmall}>
                  <Text style={styles.flairTextSmall}>{comment.flair}</Text>
                </View>
              ) : null}
              <Text style={styles.commentTime}>· {comment.postedAgo}</Text>
            </View>
            <StancePill stance={comment.stance} />
          </View>

          <Text style={styles.commentBody}>{comment.body}</Text>
          <Text style={styles.voteMeta}>▲ {comment.upvotes.toLocaleString()}</Text>

          {comment.replies.length > 0 ? (
            <View style={styles.nestedContainer}>
              {comment.replies.map((reply) => (
                <View key={reply.id} style={styles.nestedReplyCard}>
                  <View style={styles.commentHeader}>
                    <View style={styles.commentAuthorGroup}>
                      <Text style={styles.commentAuthor}>u/{reply.author}</Text>
                      {reply.flair ? (
                        <View style={styles.flairPillSmall}>
                          <Text style={styles.flairTextSmall}>{reply.flair}</Text>
                        </View>
                      ) : null}
                      <Text style={styles.commentTime}>· {reply.postedAgo}</Text>
                    </View>
                    <StancePill stance={reply.stance} />
                  </View>
                  <Text style={styles.commentBody}>{reply.body}</Text>
                  <Text style={styles.voteMeta}>▲ {reply.upvotes.toLocaleString()}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

function ChanThreadView({
  payload,
  onJumpToY,
}: {
  payload: ChanPayload;
  onJumpToY: (y: number) => void;
}) {
  const [highlightedPostNo, setHighlightedPostNo] = useState<number | null>(null);
  const postPositions = useRef<Record<number, number>>({});

  const backlinksMap = useMemo(() => {
    const map: Record<number, number[]> = {};
    for (const reply of payload.replies) {
      for (const quotedNo of reply.quotes) {
        const list = map[quotedNo] ?? [];
        if (!list.includes(reply.postNo)) {
          list.push(reply.postNo);
        }
        map[quotedNo] = list;
      }
    }
    return map;
  }, [payload.replies]);

  const handleQuotePress = (targetPostNo: number) => {
    setHighlightedPostNo((prev) => (prev === targetPostNo ? null : targetPostNo));
    const y = postPositions.current[targetPostNo];
    if (typeof y === "number") {
      onJumpToY(Math.max(0, y - 16));
    }
  };

  const opHighlighted = highlightedPostNo === payload.op.postNo;
  const opBacklinks = backlinksMap[payload.op.postNo] ?? [];

  return (
    <View style={styles.sectionStack}>
      {highlightedPostNo !== null ? (
        <View style={styles.highlightNotice}>
          <Text style={styles.highlightNoticeText}>
            Highlighting Post No.{highlightedPostNo}
          </Text>
          <Pressable onPress={() => setHighlightedPostNo(null)} hitSlop={8}>
            <Text style={styles.highlightClearText}>Clear</Text>
          </Pressable>
        </View>
      ) : null}

      <View
        onLayout={(e) => {
          postPositions.current[payload.op.postNo] = e.nativeEvent.layout.y;
        }}
        style={[
          styles.heroCard,
          styles.chanCard,
          opHighlighted && styles.chanCardHighlighted,
        ]}
      >
        <View style={styles.chanHeaderRow}>
          <Text style={[styles.accentLabel, { color: formatTheme.chan.accent }]}>
            {payload.board}
          </Text>
          <Text style={styles.chanPostNo}>No.{payload.op.postNo}</Text>
          <Text style={styles.commentTime}>{payload.op.timestamp}</Text>
        </View>

        <Text style={styles.heroTitle}>{payload.subject}</Text>
        <Text style={styles.chanAuthorLine}>{payload.op.author} (OP)</Text>

        {payload.op.greentext.length > 0 ? (
          <View style={styles.greentextBlock}>
            {payload.op.greentext.map((line, idx) => (
              <Text key={idx} style={styles.greentext}>
                {line.startsWith(">") ? line : `>${line}`}
              </Text>
            ))}
          </View>
        ) : null}

        <Text style={styles.bodyText}>{payload.op.body}</Text>

        {opBacklinks.length > 0 ? (
          <View style={styles.backlinksRow}>
            <Text style={styles.backlinksLabel}>Replies:</Text>
            {opBacklinks.map((no) => (
              <Pressable
                key={no}
                onPress={() => handleQuotePress(no)}
                style={styles.quoteChip}
              >
                <Text style={styles.quoteChipText}>{`>>${no}`}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <Text style={styles.sectionDividerLabel}>
        REPLIES ({payload.replies.length})
      </Text>

      {payload.replies.map((reply) => {
        const isHighlighted = highlightedPostNo === reply.postNo;
        const backlinks = backlinksMap[reply.postNo] ?? [];
        return (
          <View
            key={reply.postNo}
            onLayout={(e) => {
              postPositions.current[reply.postNo] = e.nativeEvent.layout.y;
            }}
            style={[
              styles.commentCard,
              styles.chanCard,
              isHighlighted && styles.chanCardHighlighted,
            ]}
          >
            <View style={styles.commentHeader}>
              <View style={styles.commentAuthorGroup}>
                <Text style={styles.chanAuthorName}>{reply.author}</Text>
                <Text style={styles.chanPostNo}>No.{reply.postNo}</Text>
                <Text style={styles.commentTime}>{reply.timestamp}</Text>
              </View>
              <StancePill stance={reply.stance} />
            </View>

            {reply.quotes.length > 0 ? (
              <View style={styles.quoteRow}>
                {reply.quotes.map((q) => {
                  const activeQuote = highlightedPostNo === q;
                  return (
                    <Pressable
                      key={q}
                      onPress={() => handleQuotePress(q)}
                      style={[
                        styles.quoteChip,
                        activeQuote && styles.quoteChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.quoteChipText,
                          activeQuote && styles.quoteChipTextActive,
                        ]}
                      >
                        {`>>${q}${q === payload.op.postNo ? " (OP)" : ""}`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            {reply.greentext.length > 0 ? (
              <View style={styles.greentextBlock}>
                {reply.greentext.map((line, idx) => (
                  <Text key={idx} style={styles.greentext}>
                    {line.startsWith(">") ? line : `>${line}`}
                  </Text>
                ))}
              </View>
            ) : null}

            <Text style={styles.commentBody}>{reply.body}</Text>

            {backlinks.length > 0 ? (
              <View style={styles.backlinksRow}>
                <Text style={styles.backlinksLabel}>Quoted by:</Text>
                {backlinks.map((no) => (
                  <Pressable
                    key={no}
                    onPress={() => handleQuotePress(no)}
                    style={styles.quoteChip}
                  >
                    <Text style={styles.quoteChipText}>{`>>${no}`}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function TweetThreadView({ payload }: { payload: TweetPayload }) {
  const leadTweet = payload.mainThread[0];

  return (
    <View style={styles.sectionStack}>
      <View style={styles.topicBanner}>
        <Text style={[styles.accentLabel, { color: formatTheme.tweet.accent }]}>
          #{payload.topicTag}
        </Text>
        <Text style={styles.commentTime}>
          {payload.mainThread.length}-part thread · {payload.replies.length} responses
        </Text>
      </View>

      <View style={styles.heroCard}>
        {payload.mainThread.map((tweet, index) => {
          const isLast = index === payload.mainThread.length - 1;
          const initials = tweet.displayName.slice(0, 2).toUpperCase();
          return (
            <View key={tweet.id} style={styles.tweetRow}>
              <View style={styles.tweetRail}>
                <View style={styles.tweetAvatar}>
                  <Text style={styles.tweetAvatarText}>{initials}</Text>
                </View>
                {!isLast ? <View style={styles.tweetConnector} /> : null}
              </View>

              <View style={[styles.tweetContent, !isLast && styles.tweetContentSpaced]}>
                <View style={styles.tweetHeaderLine}>
                  <Text style={styles.tweetDisplayName}>{tweet.displayName}</Text>
                  <Text style={styles.tweetHandle}>
                    @{tweet.handle} · {tweet.postedAgo}
                  </Text>
                </View>

                <Text style={styles.bodyText}>{tweet.body}</Text>

                {tweet.hashtags.length > 0 ? (
                  <View style={styles.hashtagRow}>
                    {tweet.hashtags.map((tag, i) => (
                      <Text key={i} style={styles.hashtagText}>
                        {tag.startsWith("#") ? tag : `#${tag}`}
                      </Text>
                    ))}
                  </View>
                ) : null}

                <View style={styles.tweetMetricsRow}>
                  <Text style={styles.tweetMetric}>♥ {tweet.likes.toLocaleString()}</Text>
                  <Text style={styles.tweetMetric}>↻ {tweet.reposts.toLocaleString()}</Text>
                  <Text style={styles.tweetMetric}>
                    💬 {tweet.repliesCount.toLocaleString()}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      <Text style={styles.sectionDividerLabel}>
        REPLIES & QUOTE TWEETS ({payload.replies.length})
      </Text>

      {payload.replies.map((reply) => (
        <View
          key={reply.id}
          style={[
            styles.commentCard,
            reply.isQuoteTweet && styles.quoteTweetCard,
          ]}
        >
          <View style={styles.commentHeader}>
            <View style={styles.commentAuthorGroup}>
              {reply.isQuoteTweet ? (
                <View style={styles.qtBadge}>
                  <Text style={styles.qtBadgeText}>QUOTE TWEET</Text>
                </View>
              ) : null}
              <Text style={styles.tweetDisplayName}>{reply.displayName}</Text>
              <Text style={styles.tweetHandle}>
                @{reply.handle} · {reply.postedAgo}
              </Text>
            </View>
            <StancePill stance={reply.stance} />
          </View>

          <Text style={styles.commentBody}>{reply.body}</Text>

          {reply.isQuoteTweet && leadTweet ? (
            <View style={styles.embeddedQuoteCard}>
              <Text style={styles.embeddedQuoteAuthor}>
                {leadTweet.displayName} @{leadTweet.handle}
              </Text>
              <Text style={styles.embeddedQuoteBody} numberOfLines={3}>
                {leadTweet.body}
              </Text>
            </View>
          ) : null}

          <View style={styles.tweetMetricsRow}>
            <Text style={styles.tweetMetric}>♥ {reply.likes.toLocaleString()}</Text>
            <Text style={styles.tweetMetric}>↻ {reply.reposts.toLocaleString()}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function BlogThreadView({ payload }: { payload: BlogPayload }) {
  const authorInitials = payload.authorName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();

  return (
    <View style={styles.sectionStack}>
      <View style={styles.heroCard}>
        <Text style={[styles.accentLabel, { color: formatTheme.blog.accent }]}>
          {payload.publication.toUpperCase()}
        </Text>

        <Text style={styles.essayTitle}>{payload.title}</Text>
        <Text style={styles.essaySubtitle}>{payload.subtitle}</Text>

        <Text style={styles.metaLine}>
          By {payload.authorName} · {payload.readTimeMin} min read · {payload.publishedAgo}
        </Text>

        <View style={styles.pullQuoteBox}>
          <Text style={styles.pullQuoteText}>“{payload.pullQuote}”</Text>
        </View>

        <View style={styles.essaySections}>
          {payload.sections.map((section, idx) => (
            <View key={idx} style={styles.essaySection}>
              <Text style={styles.essaySectionHeading}>{section.heading}</Text>
              <Text style={styles.essayBody}>{section.body}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.authorBioCard}>
        <View style={styles.authorAvatar}>
          <Text style={styles.authorAvatarText}>{authorInitials || "AU"}</Text>
        </View>
        <View style={styles.authorBioCopy}>
          <Text style={styles.authorBioEyebrow}>ABOUT THE AUTHOR</Text>
          <Text style={styles.authorBioName}>{payload.authorName}</Text>
          <Text style={styles.authorBioText}>{payload.authorBio}</Text>
        </View>
      </View>

      <Text style={styles.sectionDividerLabel}>
        READER COMMENTS ({payload.comments.length})
      </Text>

      {payload.comments.map((comment) => (
        <View key={comment.id} style={styles.commentCard}>
          <View style={styles.commentHeader}>
            <View style={styles.commentAuthorGroup}>
              <Text style={styles.commentAuthor}>{comment.author}</Text>
              <Text style={styles.commentTime}>· {comment.postedAgo}</Text>
            </View>
            <StancePill stance={comment.stance} />
          </View>
          <Text style={styles.commentBody}>{comment.body}</Text>
          <Text style={styles.voteMeta}>♥ {comment.likes.toLocaleString()}</Text>
        </View>
      ))}
    </View>
  );
}

export default function ThreadDetailScreen() {
  const router = useRouter();
  const { id, data } = useLocalSearchParams<{ id: string; data?: string }>();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const item = useMemo(() => parseFeedItemParam(data), [data]);

  const handleShare = async () => {
    if (!item) return;
    const { title, message } = buildShareText(item);
    try {
      await Share.share({ title, message });
    } catch {
      // User dismissed or native share sheet cancelled.
    }
  };

  if (!item) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
        <Stack.Screen
          options={{
            title: "Thread",
            headerStyle: { backgroundColor: palette.bg },
            headerTintColor: palette.text,
          }}
        />
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Thread payload unavailable</Text>
          <Text style={styles.emptySubtitle}>
            Could not load full thread data{id ? ` for ID ${id}` : ""}. Open a thread from
            your channel feed to read the complete broadcast.
          </Text>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>Return to Feed</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const theme = formatTheme[item.format];

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <Stack.Screen
        options={{
          title: theme.label,
          headerStyle: { backgroundColor: palette.bg },
          headerTintColor: palette.text,
          headerRight: () => (
            <Pressable
              onPress={() => void handleShare()}
              style={styles.headerShareBtn}
              hitSlop={8}
            >
              <Text style={styles.headerShareText}>Share</Text>
            </Pressable>
          ),
        }}
      />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBanner}>
          <View
            style={[
              styles.formatBadge,
              { backgroundColor: theme.bgTint, borderColor: theme.borderTint },
            ]}
          >
            <Text style={[styles.formatBadgeText, { color: theme.accent }]}>
              {theme.label.toUpperCase()}
            </Text>
          </View>

          <Text style={styles.modelMeta} numberOfLines={1}>
            {[item.archetype, item.angleTag, item.modelUsed.split("/")[1] ?? item.modelUsed]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        </View>

        {item.payload.format === "reddit" && <RedditThreadView payload={item.payload} />}
        {item.payload.format === "chan" && (
          <ChanThreadView
            payload={item.payload}
            onJumpToY={(y) => scrollRef.current?.scrollTo({ y, animated: true })}
          />
        )}
        {item.payload.format === "tweet" && <TweetThreadView payload={item.payload} />}
        {item.payload.format === "blog" && <BlogThreadView payload={item.payload} />}

        <Pressable
          style={({ pressed }) => [
            styles.shareFooterBtn,
            pressed && styles.shareFooterBtnPressed,
          ]}
          onPress={() => void handleShare()}
        >
          <Text style={styles.shareFooterBtnText}>Share Complete Thread</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  headerShareBtn: {
    backgroundColor: palette.surfaceElevated,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  headerShareText: {
    color: palette.text,
    fontSize: 12,
    fontWeight: "700",
  },
  topBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  formatBadge: {
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  formatBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  modelMeta: {
    color: palette.textSubtle,
    fontSize: 11,
    flexShrink: 1,
  },
  sectionStack: {
    gap: spacing.md,
  },
  heroCard: {
    backgroundColor: palette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  inlineMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  accentLabel: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  flairPill: {
    backgroundColor: palette.surfaceElevated,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  flairText: {
    color: palette.textMuted,
    fontSize: 11,
    fontWeight: "600",
  },
  flairPillSmall: {
    backgroundColor: palette.surface,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  flairTextSmall: {
    color: palette.textSubtle,
    fontSize: 10,
    fontWeight: "600",
  },
  metaLine: {
    color: palette.textMuted,
    fontSize: 12,
  },
  heroTitle: {
    color: palette.text,
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 27,
  },
  bodyText: {
    color: palette.text,
    fontSize: 15,
    lineHeight: 23,
  },
  statsBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.borderSubtle,
  },
  statChip: {
    color: palette.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  sectionDividerLabel: {
    color: palette.textSubtle,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.1,
    marginTop: spacing.xs,
  },
  commentCard: {
    backgroundColor: palette.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  commentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  commentAuthorGroup: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    flexShrink: 1,
  },
  commentAuthor: {
    color: palette.text,
    fontSize: 13,
    fontWeight: "700",
  },
  commentTime: {
    color: palette.textSubtle,
    fontSize: 12,
  },
  commentBody: {
    color: palette.text,
    fontSize: 14,
    lineHeight: 21,
  },
  voteMeta: {
    color: palette.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  stancePill: {
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  stancePillText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  nestedContainer: {
    marginTop: spacing.xs,
    paddingLeft: spacing.md,
    borderLeftWidth: 2,
    borderLeftColor: palette.border,
    gap: spacing.sm,
  },
  nestedReplyCard: {
    backgroundColor: palette.surfaceElevated,
    borderRadius: radii.sm,
    padding: spacing.md,
    gap: 6,
  },
  highlightNotice: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(107, 196, 94, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(107, 196, 94, 0.4)",
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  highlightNoticeText: {
    color: "#86EFAC",
    fontSize: 12,
    fontWeight: "700",
  },
  highlightClearText: {
    color: palette.text,
    fontSize: 12,
    fontWeight: "700",
  },
  chanCard: {
    borderLeftWidth: 3,
    borderLeftColor: palette.border,
  },
  chanCardHighlighted: {
    borderColor: formatTheme.chan.accent,
    borderLeftColor: formatTheme.chan.accent,
    backgroundColor: "#142018",
  },
  chanHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  chanAuthorLine: {
    color: "#86EFAC",
    fontSize: 13,
    fontWeight: "700",
  },
  chanAuthorName: {
    color: "#86EFAC",
    fontSize: 13,
    fontWeight: "700",
  },
  chanPostNo: {
    color: palette.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  greentextBlock: {
    gap: 2,
  },
  greentext: {
    color: "#78D66B",
    fontSize: 14,
    lineHeight: 20,
  },
  quoteRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  quoteChip: {
    backgroundColor: "rgba(255, 123, 84, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 123, 84, 0.35)",
    borderRadius: radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  quoteChipActive: {
    backgroundColor: "#FF7B54",
    borderColor: "#FF7B54",
  },
  quoteChipText: {
    color: "#FF7B54",
    fontSize: 12,
    fontWeight: "700",
  },
  quoteChipTextActive: {
    color: palette.bg,
  },
  backlinksRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.borderSubtle,
  },
  backlinksLabel: {
    color: palette.textSubtle,
    fontSize: 11,
    fontWeight: "600",
  },
  topicBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tweetRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  tweetRail: {
    alignItems: "center",
    width: 36,
  },
  tweetAvatar: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: palette.surfaceElevated,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: "center",
    justifyContent: "center",
  },
  tweetAvatarText: {
    color: formatTheme.tweet.accent,
    fontSize: 12,
    fontWeight: "800",
  },
  tweetConnector: {
    flex: 1,
    width: 2,
    backgroundColor: palette.border,
    marginVertical: 6,
  },
  tweetContent: {
    flex: 1,
    gap: 6,
  },
  tweetContentSpaced: {
    paddingBottom: spacing.lg,
  },
  tweetHeaderLine: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  tweetDisplayName: {
    color: palette.text,
    fontSize: 14,
    fontWeight: "700",
  },
  tweetHandle: {
    color: palette.textMuted,
    fontSize: 12,
  },
  hashtagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  hashtagText: {
    color: formatTheme.tweet.accent,
    fontSize: 13,
    fontWeight: "600",
  },
  tweetMetricsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    marginTop: 2,
  },
  tweetMetric: {
    color: palette.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  quoteTweetCard: {
    borderColor: formatTheme.tweet.borderTint,
  },
  qtBadge: {
    backgroundColor: formatTheme.tweet.bgTint,
    borderWidth: 1,
    borderColor: formatTheme.tweet.borderTint,
    borderRadius: radii.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  qtBadgeText: {
    color: formatTheme.tweet.accent,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  embeddedQuoteCard: {
    backgroundColor: palette.surfaceElevated,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.border,
    padding: spacing.md,
    gap: 4,
  },
  embeddedQuoteAuthor: {
    color: palette.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  embeddedQuoteBody: {
    color: palette.text,
    fontSize: 13,
    lineHeight: 19,
  },
  essayTitle: {
    color: palette.text,
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 31,
    letterSpacing: -0.3,
  },
  essaySubtitle: {
    color: palette.textMuted,
    fontSize: 16,
    lineHeight: 23,
  },
  pullQuoteBox: {
    backgroundColor: formatTheme.blog.bgTint,
    borderLeftWidth: 3,
    borderLeftColor: formatTheme.blog.accent,
    borderRadius: radii.sm,
    padding: spacing.md,
    marginVertical: spacing.xs,
  },
  pullQuoteText: {
    color: "#FDE68A",
    fontSize: 15,
    fontStyle: "italic",
    lineHeight: 22,
  },
  essaySections: {
    gap: spacing.lg,
    marginTop: spacing.sm,
  },
  essaySection: {
    gap: spacing.sm,
  },
  essaySectionHeading: {
    color: palette.text,
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 23,
  },
  essayBody: {
    color: palette.text,
    fontSize: 15,
    lineHeight: 24,
  },
  authorBioCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    backgroundColor: palette.surfaceElevated,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.border,
    padding: spacing.lg,
  },
  authorAvatar: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: formatTheme.blog.bgTint,
    borderWidth: 1,
    borderColor: formatTheme.blog.borderTint,
    alignItems: "center",
    justifyContent: "center",
  },
  authorAvatarText: {
    color: formatTheme.blog.accent,
    fontSize: 14,
    fontWeight: "800",
  },
  authorBioCopy: {
    flex: 1,
    gap: 4,
  },
  authorBioEyebrow: {
    color: palette.textSubtle,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  authorBioName: {
    color: palette.text,
    fontSize: 15,
    fontWeight: "700",
  },
  authorBioText: {
    color: palette.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  shareFooterBtn: {
    backgroundColor: palette.surfaceElevated,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: spacing.sm,
  },
  shareFooterBtnPressed: {
    opacity: 0.85,
  },
  shareFooterBtnText: {
    color: palette.text,
    fontSize: 14,
    fontWeight: "700",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xxl,
    gap: spacing.md,
  },
  emptyTitle: {
    color: palette.text,
    fontSize: 18,
    fontWeight: "700",
  },
  emptySubtitle: {
    color: palette.textMuted,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
  },
  backBtn: {
    backgroundColor: palette.accentStrong,
    borderRadius: radii.pill,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: spacing.xs,
  },
  backBtnText: {
    color: palette.bg,
    fontSize: 13,
    fontWeight: "700",
  },
});
