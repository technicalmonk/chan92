import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type {
  ContentFormat,
  FeedItemPayload,
  VibeConfig,
} from "@channel92/shared";

export const channels = pgTable(
  "channels",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull(),
    channelNumber: integer("channel_number").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    interests: jsonb("interests").$type<string[]>().notNull(),
    enabledFormats: jsonb("enabled_formats")
      .$type<ContentFormat[]>()
      .notNull(),
    vibeConfig: jsonb("vibe_config").$type<VibeConfig>().notNull(),
    activeNudge: text("active_nudge"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("channels_user_id_idx").on(table.userId)]
);

export const sources = pgTable(
  "sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull(),
    title: text("title").notNull(),
    author: text("author"),
    sourceType: text("source_type").notNull(), // pdf | epub | txt | md | url
    storageKey: text("storage_key"),
    sourceUrl: text("source_url"),
    status: text("status").notNull().default("pending_upload"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
    chunkCount: integer("chunk_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("sources_user_id_idx").on(table.userId)]
);

export const channelSources = pgTable(
  "channel_sources",
  {
    channelId: uuid("channel_id")
      .notNull()
      .references(() => channels.id, { onDelete: "cascade" }),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [primaryKey({ columns: [table.channelId, table.sourceId] })]
);

export const sourceChunks = pgTable(
  "source_chunks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    chapterTitle: text("chapter_title"),
    content: text("content").notNull(),
    tokenCount: integer("token_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("source_chunks_source_idx").on(table.sourceId, table.chunkIndex)]
);

export const feedItems = pgTable(
  "feed_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    channelId: uuid("channel_id")
      .notNull()
      .references(() => channels.id, { onDelete: "cascade" }),
    format: text("format").$type<ContentFormat>().notNull(),
    angleTag: text("angle_tag").notNull(),
    archetype: text("archetype").notNull(),
    payload: jsonb("payload").$type<FeedItemPayload>().notNull(),
    sourceChunkIds: jsonb("source_chunk_ids")
      .$type<string[]>()
      .notNull()
      .default([]),
    modelUsed: text("model_used").notNull(),
    isSeen: boolean("is_seen").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("feed_items_channel_created_idx").on(table.channelId, table.createdAt),
    index("feed_items_channel_seen_idx").on(table.channelId, table.isSeen),
  ]
);

export const feedFeedback = pgTable(
  "feed_feedback",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    feedItemId: uuid("feed_item_id")
      .notNull()
      .references(() => feedItems.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    signal: text("signal").notNull(), // like | more_like_this | less_like_this | seen
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("feed_feedback_item_idx").on(table.feedItemId)]
);

export const bookmarks = pgTable(
  "bookmarks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull(),
    feedItemId: uuid("feed_item_id")
      .notNull()
      .references(() => feedItems.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("bookmarks_user_item_uidx").on(table.userId, table.feedItemId),
  ]
);

export const generationJobs = pgTable(
  "generation_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    channelId: uuid("channel_id")
      .notNull()
      .references(() => channels.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("running"), // running | completed | failed
    requestedCount: integer("requested_count").notNull().default(4),
    generatedCount: integer("generated_count").notNull().default(0),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [index("generation_jobs_channel_idx").on(table.channelId, table.status)]
);
