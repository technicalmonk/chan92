import { generateText, Output } from "ai";
import {
  BlogPayloadSchema,
  ChanPayloadSchema,
  RedditPayloadSchema,
  TweetPayloadSchema,
  type FeedItemPayload,
  type VibeConfig,
} from "@channel92/shared";
import { ANTI_SLOP_RULES, buildDiversityCast } from "./diversity";
import { selectWriterModel } from "./models";
import { planFeedWave, type PlanWaveInput, type PostBrief } from "./planner";

export interface GeneratedFeedDraft {
  brief: PostBrief;
  payload: FeedItemPayload;
  modelUsed: string;
}

function formatSpecificInstructions(brief: PostBrief): string {
  switch (brief.format) {
    case "reddit":
      return `FORMAT: REDDIT THREAD
- Subreddit: use "${brief.targetCommunity}" (ensure it starts with "r/").
- Write an authentic OP post (engaging title, specific body with a clear opinion or observation).
- Generate 4 to 6 top-level comments with varied upvotes (including at least one mildly controversial/low-score take) and 1-2 nested replies on at least 3 of them.
- Make usernames realistic and varied (no generic "BookLover123").`;
    case "chan":
      return `FORMAT: 4CHAN ANONYMOUS BOARD THREAD
- Board: use "${brief.targetCommunity}" (short slash board like "/lit/", "/g/", "/his/", "/tv/", "/sci/").
- OP has a realistic 8-digit postNo (e.g. 92481001), optional greentext lines (starting with ">"), and a punchy provocative prompt.
- Generate 6 to 8 replies with sequential postNos, realistic "quotes" arrays referencing OP or earlier replies' postNos, occasional greentext, skeptical banter, niche insights, and rapid-fire back-and-forth.
- Keep it witty, contrarian, and culture-authentic WITHOUT slurs, bigotry, or offensive hate speech.`;
    case "tweet":
      return `FORMAT: X / MICROBLOG THREAD + REPLIES
- Main thread: 1 to 3 sharp tweets from an opinionated account (punchy hook in tweet 1, concrete punchline/evidence in follow-ups).
- Generate 5 to 6 replies mixing Quote-Tweets (isQuoteTweet: true) and direct replies: include a sharp dunk, an earnest "wait actually..." addition, a funny tangent, and a specialist correction.`;
    case "blog":
      return `FORMAT: INDEPENDENT BLOG / SUBSTACK ESSAY + READER COMMENTS
- Publication: "${brief.targetCommunity}".
- Write a sharp, voice-driven mini-essay (2 to 4 crisp sections, a memorable pullQuote, and a realistic author bio).
- Generate 4 to 5 thoughtful, opinionated reader comments (including a skeptical reader pushing back on a specific section and another bringing a surprising parallel).`;
  }
}

export async function generateFeedItemFromBrief(params: {
  brief: PostBrief;
  index: number;
  channelName: string;
  interests: string[];
  vibeConfig: VibeConfig;
  sourceContext?: string;
}): Promise<GeneratedFeedDraft> {
  const { primary, fallbacks } = selectWriterModel(params.index, params.brief.format);
  const { frictionDirectives } = buildDiversityCast(params.vibeConfig, 6);

  const system = `You are Channel92's simulated internet writer. Your job is to create hyper-believable, lively, multi-perspective online discourse that feels like stumbling onto the best thread on the internet at 1 AM.

${ANTI_SLOP_RULES}

${frictionDirectives}`;

  const prompt = `CHANNEL: ${params.channelName}
INTERESTS: ${params.interests.join(", ")}
POST ARCHETYPE: ${params.brief.archetype}
PREMISE: ${params.brief.premise}
CORE TENSION / DEBATE HOOK: ${params.brief.tensionHook}
${params.sourceContext ? `\nSOURCE CONTEXT TO REFERENCE NATURALLY:\n${params.sourceContext}` : ""}

${formatSpecificInstructions(params.brief)}`;

  const gatewayOptions =
    fallbacks.length > 0
      ? { gateway: { models: fallbacks } }
      : undefined;

  if (params.brief.format === "reddit") {
    const { output } = await generateText({
      model: primary,
      temperature: 0.9,
      system,
      prompt,
      providerOptions: gatewayOptions,
      output: Output.object({ schema: RedditPayloadSchema }),
    });
    return { brief: params.brief, payload: output, modelUsed: primary };
  }

  if (params.brief.format === "chan") {
    const { output } = await generateText({
      model: primary,
      temperature: 0.95,
      system,
      prompt,
      providerOptions: gatewayOptions,
      output: Output.object({ schema: ChanPayloadSchema }),
    });
    return { brief: params.brief, payload: output, modelUsed: primary };
  }

  if (params.brief.format === "tweet") {
    const { output } = await generateText({
      model: primary,
      temperature: 0.92,
      system,
      prompt,
      providerOptions: gatewayOptions,
      output: Output.object({ schema: TweetPayloadSchema }),
    });
    return { brief: params.brief, payload: output, modelUsed: primary };
  }

  const { output } = await generateText({
    model: primary,
    temperature: 0.85,
    system,
    prompt,
    providerOptions: gatewayOptions,
    output: Output.object({ schema: BlogPayloadSchema }),
  });
  return { brief: params.brief, payload: output, modelUsed: primary };
}

export async function generateChannelWave(
  input: PlanWaveInput
): Promise<GeneratedFeedDraft[]> {
  const briefs = await planFeedWave(input);
  const sourceContext =
    input.sourceExcerpts && input.sourceExcerpts.length > 0
      ? input.sourceExcerpts
          .map(
            (s) =>
              `[${s.sourceTitle}${s.chapterTitle ? ` - ${s.chapterTitle}` : ""}]: ${s.content.slice(0, 700)}`
          )
          .join("\n\n")
      : undefined;

  const settled = await Promise.allSettled(
    briefs.map((brief, index) =>
      generateFeedItemFromBrief({
        brief,
        index,
        channelName: input.channelName,
        interests: input.interests,
        vibeConfig: input.vibeConfig,
        sourceContext,
      })
    )
  );

  const drafts: GeneratedFeedDraft[] = [];
  for (const res of settled) {
    if (res.status === "fulfilled") {
      drafts.push(res.value);
    } else {
      console.error("[Channel92 AI] Failed to generate wave item:", res.reason);
    }
  }
  return drafts;
}
