import { generateText, Output } from "ai";
import { z } from "zod";
import {
  BlogCommentSchema,
  ChanReplySchema,
  RedditCommentSchema,
  TweetReplySchema,
  type BlogPayload,
  type ChanPayload,
  type ContentFormat,
  type FeedItemPayload,
  type RedditPayload,
  type TweetPayload,
  type VibeConfig,
} from "@channel92/shared";
import { ANTI_SLOP_RULES, buildDiversityCast } from "./diversity";
import { generateFeedItemFromBrief } from "./generator";
import { getPlannerModel, selectWriterModel } from "./models";
import type { PostBrief } from "./planner";

export interface ExpandFeedThreadParams {
  channelName: string;
  interests: string[];
  vibeConfig: VibeConfig;
  payload: FeedItemPayload;
  nudge?: string;
}

export interface ExpandFeedThreadResult {
  payload: FeedItemPayload;
  addedCount: number;
  modelUsed: string;
}

export interface RemixFeedItemParams {
  channelName: string;
  interests: string[];
  vibeConfig: VibeConfig;
  sourcePayload: FeedItemPayload;
  targetFormat: ContentFormat;
}

export interface RemixFeedItemResult {
  payload: FeedItemPayload;
  angleTag: string;
  modelUsed: string;
}

function summarizePayloadForContext(payload: FeedItemPayload): string {
  switch (payload.format) {
    case "reddit": {
      const commentsSummary = payload.comments
        .slice(-10)
        .map((c) => {
          const repliesText = c.replies
            .map((r) => `    - u/${r.author} [${r.stance}]: ${r.body}`)
            .join("\n");
          return `- u/${c.author} (${c.upvotes} pts) [${c.stance}]: ${c.body}${repliesText ? `\n${repliesText}` : ""}`;
        })
        .join("\n");
      return [
        `FORMAT: Reddit (${payload.subreddit})`,
        `TITLE: ${payload.title}`,
        `OP (u/${payload.author}): ${payload.body}`,
        `EXISTING COMMENTS (${payload.comments.length}):`,
        commentsSummary || "(none)",
      ].join("\n");
    }
    case "chan": {
      const repliesSummary = payload.replies
        .slice(-12)
        .map((r) => {
          const quotes = r.quotes.map((q) => `>>${q}`).join(" ");
          const green = r.greentext.join(" | ");
          return `- No.${r.postNo} (${r.author}) [${r.stance}] ${quotes} ${green} ${r.body}`.trim();
        })
        .join("\n");
      return [
        `FORMAT: Imageboard (${payload.board})`,
        `SUBJECT: ${payload.subject}`,
        `OP No.${payload.op.postNo} (${payload.op.author}): ${payload.op.greentext.join(" | ")} ${payload.op.body}`.trim(),
        `EXISTING REPLIES (${payload.replies.length}):`,
        repliesSummary || "(none)",
      ].join("\n");
    }
    case "tweet": {
      const threadSummary = payload.mainThread
        .map((t, i) => `Tweet ${i + 1} (${t.displayName} ${t.handle}): ${t.body}`)
        .join("\n");
      const repliesSummary = payload.replies
        .slice(-10)
        .map(
          (r) =>
            `- ${r.isQuoteTweet ? "[QT]" : "[Reply]"} ${r.displayName} ${r.handle} [${r.stance}]: ${r.body}`
        )
        .join("\n");
      return [
        `FORMAT: Microblog (${payload.topicTag})`,
        `MAIN THREAD:`,
        threadSummary,
        `EXISTING REPLIES (${payload.replies.length}):`,
        repliesSummary || "(none)",
      ].join("\n");
    }
    case "blog": {
      const sectionsSummary = payload.sections
        .map((s) => `## ${s.heading}\n${s.body.slice(0, 450)}`)
        .join("\n\n");
      const commentsSummary = payload.comments
        .slice(-10)
        .map((c) => `- ${c.author} [${c.stance}]: ${c.body}`)
        .join("\n");
      return [
        `FORMAT: Blog Essay (${payload.publication})`,
        `TITLE: ${payload.title}`,
        `SUBTITLE: ${payload.subtitle}`,
        `AUTHOR: ${payload.authorName}`,
        `PULL QUOTE: "${payload.pullQuote}"`,
        `SECTIONS:\n${sectionsSummary}`,
        `EXISTING READER COMMENTS (${payload.comments.length}):`,
        commentsSummary || "(none)",
      ].join("\n");
    }
  }
}

function makeUniqueId(prefix: string, index: number, existingIds: Set<string>): string {
  const stamp = Date.now().toString(36);
  let candidate = `${prefix}-${stamp}-${index + 1}`;
  let suffix = 1;
  while (existingIds.has(candidate)) {
    candidate = `${prefix}-${stamp}-${index + 1}-${suffix++}`;
  }
  existingIds.add(candidate);
  return candidate;
}

export async function expandFeedThread(
  params: ExpandFeedThreadParams
): Promise<ExpandFeedThreadResult> {
  const existingCount =
    params.payload.format === "reddit"
      ? params.payload.comments.length
      : params.payload.format === "chan"
        ? params.payload.replies.length
        : params.payload.format === "tweet"
          ? params.payload.replies.length
          : params.payload.comments.length;

  const { primary, fallbacks } = selectWriterModel(
    existingCount + Math.floor(Math.random() * 4),
    params.payload.format
  );
  const { frictionDirectives } = buildDiversityCast(params.vibeConfig, 4);

  const system = `You are Channel92's simulated internet thread continuation engine.
Your job is to organically extend an active online thread with 3 to 4 brand-new, lively, contrasting follow-up comments or replies that react to OP and to specific points already made in the thread.

${ANTI_SLOP_RULES}

${frictionDirectives}`;

  const threadContext = summarizePayloadForContext(params.payload);
  const nudgeBlock = params.nudge?.trim()
    ? `\nUSER NUDGE / STEERING DIRECTION FOR THESE NEW REPLIES:\n${params.nudge.trim()}\n`
    : "";

  const basePrompt = `CHANNEL: ${params.channelName}
INTERESTS: ${params.interests.join(", ")}
${nudgeBlock}
EXISTING THREAD TO CONTINUE:
${threadContext}`;

  const gatewayOptions =
    fallbacks.length > 0 ? { gateway: { models: fallbacks } } : undefined;

  if (params.payload.format === "reddit") {
    const existingAuthors = new Set<string>([
      params.payload.author,
      ...params.payload.comments.flatMap((c) => [
        c.author,
        ...c.replies.map((r) => r.author),
      ]),
    ]);
    const existingIds = new Set<string>(
      params.payload.comments.flatMap((c) => [
        c.id,
        ...c.replies.map((r) => r.id),
      ])
    );

    const { output } = await generateText({
      model: primary,
      temperature: 0.92,
      system,
      providerOptions: gatewayOptions,
      output: Output.object({
        schema: z.object({
          comments: z.array(RedditCommentSchema).min(3).max(4),
        }),
      }),
      prompt: `${basePrompt}

TASK: Generate 3 to 4 NEW top-level Reddit comments to append to this thread.
- Include 1-2 nested replies under at least 2 of the new comments.
- Do NOT reuse these existing usernames: ${[...existingAuthors].slice(0, 20).join(", ")}.
- Reference concrete details from OP or push back on earlier commenters.
- Use fresh relative timestamps (e.g., "24m ago", "11m ago", "4m ago", "just now") and realistic varied upvotes.`,
    });

    const normalized = output.comments.map((comment, idx) => ({
      ...comment,
      id: existingIds.has(comment.id)
        ? makeUniqueId("rc", idx, existingIds)
        : (existingIds.add(comment.id), comment.id),
      replies: comment.replies.map((reply, rIdx) => ({
        ...reply,
        id: existingIds.has(reply.id)
          ? makeUniqueId(`rr-${idx}`, rIdx, existingIds)
          : (existingIds.add(reply.id), reply.id),
      })),
    }));

    const merged: RedditPayload = {
      ...params.payload,
      comments: [...params.payload.comments, ...normalized],
    };
    return {
      payload: merged,
      addedCount: normalized.length,
      modelUsed: primary,
    };
  }

  if (params.payload.format === "chan") {
    const chanPayload = params.payload;
    const existingPostNos = [
      chanPayload.op.postNo,
      ...chanPayload.replies.map((r) => r.postNo),
    ];
    const maxPostNo = Math.max(...existingPostNos);

    const { output } = await generateText({
      model: primary,
      temperature: 0.95,
      system,
      providerOptions: gatewayOptions,
      output: Output.object({
        schema: z.object({
          replies: z.array(ChanReplySchema).min(3).max(4),
        }),
      }),
      prompt: `${basePrompt}

TASK: Generate 3 to 4 NEW anonymous board replies to append to this thread.
- Existing post numbers you can quote in the "quotes" array: ${existingPostNos.join(", ")}.
- Assign strictly increasing 8-digit postNo values starting AFTER ${maxPostNo} (e.g., ${maxPostNo + 3}, ${maxPostNo + 7}, ...).
- Quote earlier postNos directly (including OP ${chanPayload.op.postNo} or earlier replies), mix greentext lines starting with ">", sharp counterpoints, niche tangents, and dry wit.
- Keep it spirited and board-authentic WITHOUT slurs, bigotry, or hate speech.`,
    });

    const validQuotable = new Set<number>(existingPostNos);
    const remappedPostNos = new Map<number, number>();
    let cursorPostNo = maxPostNo;

    const normalized = output.replies.map((reply) => {
      const nextPostNo =
        reply.postNo > cursorPostNo
          ? reply.postNo
          : cursorPostNo + Math.floor(Math.random() * 5) + 2;
      remappedPostNos.set(reply.postNo, nextPostNo);
      cursorPostNo = nextPostNo;

      const cleanedQuotes = Array.from(
        new Set(
          reply.quotes
            .map((q) => remappedPostNos.get(q) ?? q)
            .filter((q) => validQuotable.has(q) && q < nextPostNo)
        )
      );
      if (cleanedQuotes.length === 0) {
        cleanedQuotes.push(
          existingPostNos[existingPostNos.length - 1] ?? chanPayload.op.postNo
        );
      }

      validQuotable.add(nextPostNo);
      return {
        ...reply,
        postNo: nextPostNo,
        quotes: cleanedQuotes,
      };
    });

    const merged: ChanPayload = {
      ...chanPayload,
      replies: [...chanPayload.replies, ...normalized],
    };
    return {
      payload: merged,
      addedCount: normalized.length,
      modelUsed: primary,
    };
  }

  if (params.payload.format === "tweet") {
    const existingHandles = new Set<string>([
      ...params.payload.mainThread.map((t) => t.handle),
      ...params.payload.replies.map((r) => r.handle),
    ]);
    const existingIds = new Set<string>([
      ...params.payload.mainThread.map((t) => t.id),
      ...params.payload.replies.map((r) => r.id),
    ]);

    const { output } = await generateText({
      model: primary,
      temperature: 0.93,
      system,
      providerOptions: gatewayOptions,
      output: Output.object({
        schema: z.object({
          replies: z.array(TweetReplySchema).min(3).max(4),
        }),
      }),
      prompt: `${basePrompt}

TASK: Generate 3 to 4 NEW X / microblog replies and quote-tweets to append to this conversation.
- Mix Quote Tweets (isQuoteTweet: true, at least 1-2) and direct replies (isQuoteTweet: false).
- Do NOT reuse these existing handles: ${[...existingHandles].slice(0, 20).join(", ")}.
- Make them react to the main thread or dunk on / riff off earlier replies with punchy cadence and fresh timestamps ("19m", "8m", "2m").`,
    });

    const normalized = output.replies.map((reply, idx) => ({
      ...reply,
      id: existingIds.has(reply.id)
        ? makeUniqueId("tr", idx, existingIds)
        : (existingIds.add(reply.id), reply.id),
    }));

    const merged: TweetPayload = {
      ...params.payload,
      replies: [...params.payload.replies, ...normalized],
    };
    return {
      payload: merged,
      addedCount: normalized.length,
      modelUsed: primary,
    };
  }

  // Blog format
  const existingAuthors = new Set<string>([
    params.payload.authorName,
    ...params.payload.comments.map((c) => c.author),
  ]);
  const existingIds = new Set<string>(params.payload.comments.map((c) => c.id));

  const { output } = await generateText({
    model: primary,
    temperature: 0.88,
    system,
    providerOptions: gatewayOptions,
    output: Output.object({
      schema: z.object({
        comments: z.array(BlogCommentSchema).min(3).max(4),
      }),
    }),
    prompt: `${basePrompt}

TASK: Generate 3 to 4 NEW thoughtful, opinionated reader comments to append beneath this essay.
- Do NOT reuse these existing names: ${[...existingAuthors].slice(0, 20).join(", ")}.
- Engage directly with specific essay sections, the pull quote, or earlier reader comments with contrasting perspectives and fresh timestamps ("35m ago", "14m ago", "just now").`,
  });

  const normalized = output.comments.map((comment, idx) => ({
    ...comment,
    id: existingIds.has(comment.id)
      ? makeUniqueId("bc", idx, existingIds)
      : (existingIds.add(comment.id), comment.id),
  }));

  const merged: BlogPayload = {
    ...params.payload,
    comments: [...params.payload.comments, ...normalized],
  };
  return {
    payload: merged,
    addedCount: normalized.length,
    modelUsed: primary,
  };
}

const RemixBriefSchema = z.object({
  angleTag: z.string(),
  premise: z.string(),
  tensionHook: z.string(),
  targetCommunity: z.string(),
});

export async function remixFeedItem(
  params: RemixFeedItemParams
): Promise<RemixFeedItemResult> {
  const sourceSummary = summarizePayloadForContext(params.sourcePayload);

  const targetCommunityHint =
    params.targetFormat === "reddit"
      ? `a realistic subreddit name starting with "r/" (e.g. "r/urbanplanning")`
      : params.targetFormat === "chan"
        ? `a short slash imageboard name (e.g. "/lit/", "/g/", "/his/", "/tv/", "/sci/")`
        : params.targetFormat === "tweet"
          ? `a crisp microblog community tag (e.g. "indie-audio twitter")`
          : `an evocative independent blog or Substack publication name (e.g. "Signal & Static")`;

  const { output: planned } = await generateText({
    model: getPlannerModel(),
    temperature: 0.9,
    output: Output.object({ schema: RemixBriefSchema }),
    prompt: `You are Channel92's Format Remix Editor.
Reimagine the core debate, insight, or cultural tension from the source post below into a brand-new post native to the "${params.targetFormat}" format.

CHANNEL: ${params.channelName}
INTERESTS: ${params.interests.join(", ")}
SOURCE FORMAT: ${params.sourcePayload.format}
TARGET FORMAT: ${params.targetFormat}

SOURCE POST & DISCUSSION:
${sourceSummary}

REQUIREMENTS:
- Do NOT copy the source post verbatim; reframe its central question/premise through the native voice, stakes, and structure of "${params.targetFormat}".
- Incorporate the sharpest counter-angle or tangent that emerged in the source discussion as fuel for the new thread.
- "angleTag": a crisp 3-7 word fingerprint for this remixed angle.
- "premise": the fresh framing for the new "${params.targetFormat}" post.
- "tensionHook": the debatable claim or paradox that will spark lively pushback among fresh personas.
- "targetCommunity": ${targetCommunityHint}.`,
  });

  const brief: PostBrief = {
    format: params.targetFormat,
    archetype: "Format Remix",
    angleTag: planned.angleTag,
    premise: planned.premise,
    tensionHook: planned.tensionHook,
    targetCommunity: planned.targetCommunity,
  };

  const draft = await generateFeedItemFromBrief({
    brief,
    index: Math.floor(Math.random() * 4),
    channelName: params.channelName,
    interests: params.interests,
    vibeConfig: params.vibeConfig,
    sourceContext: `REMIXED FROM A ${params.sourcePayload.format.toUpperCase()} DISCUSSION (reimagine in fresh voices and completely new personas — do not recycle usernames or copy wording):\n${sourceSummary.slice(0, 1400)}`,
  });

  return {
    payload: draft.payload,
    angleTag: brief.angleTag,
    modelUsed: draft.modelUsed,
  };
}
