import { z } from 'zod';

/**
 * Schema definitions for platform-specific content
 * Used to validate JSON responses from Koboldcpp
 */

// Reddit Content Schema
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const RedditCommentSchema: z.ZodType<any> = z.object({
  id: z.string(),
  author: z.string(),
  content: z.string(),
  score: z.number(),
  depth: z.number().optional().default(0),
  replies: z.lazy(() => z.array(RedditCommentSchema)).optional()
});

export const RedditPostSchema = z.object({
  content: z.string(),
  author: z.string(),
  score: z.number()
});

export const RedditContentSchema = z.object({
  title: z.string(),
  post: RedditPostSchema,
  comments: z.array(RedditCommentSchema).optional().default([])
});

// 4chan Content Schema
export const ChanReplySchema = z.object({
  id: z.string(),
  postNumber: z.string(),
  content: z.string(),
  quotingIds: z.array(z.string()).optional().default([])
});

export const ChanPostSchema = z.object({
  postId: z.string(),
  content: z.string()
});

export const ChanContentSchema = z.object({
  title: z.string(),
  post: ChanPostSchema,
  replies: z.array(ChanReplySchema).optional().default([])
});

// Twitter Content Schema
export const TwitterTweetSchema = z.object({
  id: z.string(),
  author: z.string(),
  username: z.string(),
  content: z.string(),
  likes: z.number(),
  retweets: z.number(),
  time: z.string()
});

export const TwitterReplySchema = z.object({
  id: z.string(),
  author: z.string(),
  username: z.string(),
  content: z.string(),
  likes: z.number(),
  retweets: z.number(),
  time: z.string(),
  replyTo: z.string()
});

export const TwitterContentSchema = z.object({
  mainThread: z.array(TwitterTweetSchema),
  replies: z.array(TwitterReplySchema).optional().default([])
});

// Blog Content Schema
export const BlogSectionSchema = z.object({
  id: z.string(),
  level: z.number().min(1).max(3),
  title: z.string().optional(),
  content: z.string()
});

export const BlogContentSchema = z.object({
  title: z.string(),
  subtitle: z.string().optional(),
  author: z.string(),
  publishDate: z.string(),
  content: z.object({
    sections: z.array(BlogSectionSchema)
  }),
  tags: z.array(z.string()).optional().default([])
});

// Union type for all platform content
export const PlatformContentSchema = z.union([
  RedditContentSchema,
  ChanContentSchema,
  TwitterContentSchema,
  BlogContentSchema
]);

// Type exports
export type RedditComment = z.infer<typeof RedditCommentSchema>;
export type RedditPost = z.infer<typeof RedditPostSchema>;
export type RedditContent = z.infer<typeof RedditContentSchema>;

export type ChanReply = z.infer<typeof ChanReplySchema>;
export type ChanPost = z.infer<typeof ChanPostSchema>;
export type ChanContent = z.infer<typeof ChanContentSchema>;

export type TwitterTweet = z.infer<typeof TwitterTweetSchema>;
export type TwitterReply = z.infer<typeof TwitterReplySchema>;
export type TwitterContent = z.infer<typeof TwitterContentSchema>;

export type BlogSection = z.infer<typeof BlogSectionSchema>;
export type BlogContent = z.infer<typeof BlogContentSchema>;

export type PlatformContent = z.infer<typeof PlatformContentSchema>;

/**
 * Validate and parse platform content from LLM response
 */
export function validatePlatformContent(
  jsonString: string,
  platform: 'reddit' | '4chan' | 'twitter' | 'blog'
): { success: true; data: PlatformContent } | { success: false; error: string } {
  try {
    // Parse JSON
    const parsed = JSON.parse(jsonString);

    // Select appropriate schema based on platform
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let schema: z.ZodType<any>;
    switch (platform) {
      case 'reddit':
        schema = RedditContentSchema;
        break;
      case '4chan':
        schema = ChanContentSchema;
        break;
      case 'twitter':
        schema = TwitterContentSchema;
        break;
      case 'blog':
        schema = BlogContentSchema;
        break;
      default:
        return { success: false, error: `Unknown platform: ${platform}` };
    }

    // Validate against schema
    const validated = schema.parse(parsed);

    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
      return { success: false, error: `Schema validation failed: ${errorMessages}` };
    }

    if (error instanceof SyntaxError) {
      return { success: false, error: `Invalid JSON: ${error.message}` };
    }

    return { success: false, error: `Validation error: ${error instanceof Error ? error.message : 'Unknown error'}` };
  }
}

/**
 * Extract JSON from markdown code blocks or plain text
 */
export function extractJSON(text: string): string | null {
  // Try to find JSON in markdown code blocks
  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (codeBlockMatch) {
    return codeBlockMatch[1].trim();
  }

  // Try to find JSON object directly
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return jsonMatch[0];
  }

  return null;
}
