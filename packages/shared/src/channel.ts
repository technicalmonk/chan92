import { z } from "zod";
import { ALL_CONTENT_FORMATS, ContentFormatSchema, FeedItemPayloadSchema } from "./formats";

export const VibeConfigSchema = z.object({
  /** 0 = Academic/Serious, 100 = Playful/Chaotic */
  tone: z.number().min(0).max(100).default(45),
  /** 0 = Quick Bites, 100 = Deep Dives */
  depth: z.number().min(0).max(100).default(55),
  /** 0 = Cozy Consensus, 100 = Spicy Debate & Contrarian Pushback */
  friction: z.number().min(0).max(100).default(70),
});
export type VibeConfig = z.infer<typeof VibeConfigSchema>;

export const ChannelSchema = z.object({
  id: z.string().uuid(),
  userId: z.string(),
  channelNumber: z.number().int().min(1),
  name: z.string().min(1).max(80),
  description: z.string().max(400).nullable(),
  interests: z.array(z.string().min(1).max(60)).min(1).max(12),
  enabledFormats: z.array(ContentFormatSchema).min(1),
  vibeConfig: VibeConfigSchema,
  activeNudge: z.string().max(280).nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Channel = z.infer<typeof ChannelSchema>;

export const CreateChannelInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(400).optional(),
  interests: z.array(z.string().trim().min(1).max(60)).min(1).max(12),
  enabledFormats: z.array(ContentFormatSchema).min(1).default(ALL_CONTENT_FORMATS),
  vibeConfig: VibeConfigSchema.optional(),
  activeNudge: z.string().trim().max(280).optional(),
});
export type CreateChannelInput = z.infer<typeof CreateChannelInputSchema>;

export const UpdateChannelInputSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(400).nullable().optional(),
  interests: z.array(z.string().trim().min(1).max(60)).min(1).max(12).optional(),
  enabledFormats: z.array(ContentFormatSchema).min(1).optional(),
  vibeConfig: VibeConfigSchema.optional(),
  activeNudge: z.string().trim().max(280).nullable().optional(),
});
export type UpdateChannelInput = z.infer<typeof UpdateChannelInputSchema>;

export const FeedItemSchema = z.object({
  id: z.string().uuid(),
  channelId: z.string().uuid(),
  format: ContentFormatSchema,
  angleTag: z.string(),
  archetype: z.string(),
  payload: FeedItemPayloadSchema,
  sourceChunkIds: z.array(z.string().uuid()).default([]),
  modelUsed: z.string(),
  isSeen: z.boolean(),
  isBookmarked: z.boolean().optional(),
  createdAt: z.string(),
});
export type FeedItem = z.infer<typeof FeedItemSchema>;

export const FeedbackSignalSchema = z.enum([
  "like",
  "more_like_this",
  "less_like_this",
  "seen",
]);
export type FeedbackSignal = z.infer<typeof FeedbackSignalSchema>;

export const SourceTypeSchema = z.enum(["pdf", "epub", "txt", "md", "url"]);
export type SourceType = z.infer<typeof SourceTypeSchema>;

export const SourceStatusSchema = z.enum([
  "pending_upload",
  "processing",
  "ready",
  "failed",
]);
export type SourceStatus = z.infer<typeof SourceStatusSchema>;

export const SourceSchema = z.object({
  id: z.string().uuid(),
  userId: z.string(),
  title: z.string(),
  author: z.string().nullable(),
  sourceType: SourceTypeSchema,
  storageKey: z.string().nullable(),
  sourceUrl: z.string().nullable(),
  status: SourceStatusSchema,
  chunkCount: z.number().int(),
  createdAt: z.string(),
});
export type Source = z.infer<typeof SourceSchema>;

export const GenerateBatchInputSchema = z.object({
  count: z.number().int().min(1).max(8).default(4),
  format: ContentFormatSchema.optional(),
  nudge: z.string().trim().max(280).optional(),
});
export type GenerateBatchInput = z.infer<typeof GenerateBatchInputSchema>;

export const PresignSourceInputSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  contentType: z.string().trim().min(1).max(120),
  sourceType: SourceTypeSchema.exclude(["url"]),
  title: z.string().trim().min(1).max(160).optional(),
  author: z.string().trim().max(120).optional(),
  channelId: z.string().uuid().optional(),
});
export type PresignSourceInput = z.infer<typeof PresignSourceInputSchema>;
