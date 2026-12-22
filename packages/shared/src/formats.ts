import { z } from "zod";

export const ContentFormatSchema = z.enum(["reddit", "chan", "tweet", "blog"]);
export type ContentFormat = z.infer<typeof ContentFormatSchema>;

export const ALL_CONTENT_FORMATS: ContentFormat[] = [
  "reddit",
  "chan",
  "tweet",
  "blog",
];

// Explicit 2-level nesting avoids recursive JSON Schema errors on fast/cheap models
export const RedditReplySchema = z.object({
  id: z.string(),
  author: z.string(),
  flair: z.string().nullable(),
  postedAgo: z.string(),
  body: z.string(),
  upvotes: z.number().int(),
  stance: z.string(),
});

export const RedditCommentSchema = z.object({
  id: z.string(),
  author: z.string(),
  flair: z.string().nullable(),
  postedAgo: z.string(),
  body: z.string(),
  upvotes: z.number().int(),
  stance: z.string(),
  replies: z.array(RedditReplySchema),
});

export const RedditPayloadSchema = z.object({
  format: z.literal("reddit"),
  subreddit: z.string(),
  flair: z.string().nullable(),
  title: z.string(),
  author: z.string(),
  postedAgo: z.string(),
  body: z.string(),
  upvotes: z.number().int(),
  upvoteRatio: z.number().min(0.3).max(1),
  comments: z.array(RedditCommentSchema),
});

export const ChanReplySchema = z.object({
  postNo: z.number().int(),
  author: z.string(),
  timestamp: z.string(),
  quotes: z.array(z.number().int()),
  greentext: z.array(z.string()),
  body: z.string(),
  stance: z.string(),
});

export const ChanPayloadSchema = z.object({
  format: z.literal("chan"),
  board: z.string(),
  subject: z.string(),
  op: z.object({
    postNo: z.number().int(),
    author: z.string(),
    timestamp: z.string(),
    greentext: z.array(z.string()),
    body: z.string(),
  }),
  replies: z.array(ChanReplySchema),
});

export const TweetPostSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  handle: z.string(),
  postedAgo: z.string(),
  body: z.string(),
  hashtags: z.array(z.string()),
  likes: z.number().int(),
  reposts: z.number().int(),
  repliesCount: z.number().int(),
});

export const TweetReplySchema = z.object({
  id: z.string(),
  displayName: z.string(),
  handle: z.string(),
  postedAgo: z.string(),
  isQuoteTweet: z.boolean(),
  body: z.string(),
  likes: z.number().int(),
  reposts: z.number().int(),
  stance: z.string(),
});

export const TweetPayloadSchema = z.object({
  format: z.literal("tweet"),
  topicTag: z.string(),
  mainThread: z.array(TweetPostSchema).min(1).max(4),
  replies: z.array(TweetReplySchema),
});

export const BlogSectionSchema = z.object({
  heading: z.string(),
  body: z.string(),
});

export const BlogCommentSchema = z.object({
  id: z.string(),
  author: z.string(),
  postedAgo: z.string(),
  body: z.string(),
  likes: z.number().int(),
  stance: z.string(),
});

export const BlogPayloadSchema = z.object({
  format: z.literal("blog"),
  publication: z.string(),
  title: z.string(),
  subtitle: z.string(),
  authorName: z.string(),
  authorBio: z.string(),
  readTimeMin: z.number().int().min(1).max(30),
  publishedAgo: z.string(),
  pullQuote: z.string(),
  sections: z.array(BlogSectionSchema).min(2).max(5),
  comments: z.array(BlogCommentSchema),
});

export const FeedItemPayloadSchema = z.discriminatedUnion("format", [
  RedditPayloadSchema,
  ChanPayloadSchema,
  TweetPayloadSchema,
  BlogPayloadSchema,
]);

export type RedditPayload = z.infer<typeof RedditPayloadSchema>;
export type ChanPayload = z.infer<typeof ChanPayloadSchema>;
export type TweetPayload = z.infer<typeof TweetPayloadSchema>;
export type BlogPayload = z.infer<typeof BlogPayloadSchema>;
export type FeedItemPayload = z.infer<typeof FeedItemPayloadSchema>;
