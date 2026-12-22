import { generateText, Output } from "ai";
import { z } from "zod";
import {
  ContentFormatSchema,
  type ContentFormat,
  type VibeConfig,
} from "@channel92/shared";
import { POST_ARCHETYPES } from "./diversity";
import { getPlannerModel } from "./models";

export const PostBriefSchema = z.object({
  format: ContentFormatSchema,
  archetype: z.string(),
  angleTag: z.string(),
  premise: z.string(),
  tensionHook: z.string(),
  targetCommunity: z.string(),
});

export type PostBrief = z.infer<typeof PostBriefSchema>;

export interface PlanWaveInput {
  channelName: string;
  channelDescription?: string | null;
  interests: string[];
  enabledFormats: ContentFormat[];
  vibeConfig: VibeConfig;
  activeNudge?: string | null;
  count: number;
  forcedFormat?: ContentFormat;
  recentAngleTags?: string[];
  likedAngles?: string[];
  dislikedAngles?: string[];
  sourceExcerpts?: { sourceTitle: string; chapterTitle?: string | null; content: string }[];
}

export async function planFeedWave(input: PlanWaveInput): Promise<PostBrief[]> {
  const formats = input.forcedFormat
    ? [input.forcedFormat]
    : input.enabledFormats;

  const PlanOutputSchema = z.object({
    briefs: z.array(PostBriefSchema).min(1).max(input.count),
  });

  const sourceBlock =
    input.sourceExcerpts && input.sourceExcerpts.length > 0
      ? `\nATTACHED SOURCE PASSAGES (ground at least half of the briefs in specific moments, ideas, or quotes from these):\n${input.sourceExcerpts
          .map(
            (s, i) =>
              `[Source ${i + 1}: ${s.sourceTitle}${s.chapterTitle ? ` — ${s.chapterTitle}` : ""}]\n${s.content.slice(0, 900)}`
          )
          .join("\n\n")}`
      : "";

  const recentBlock =
    input.recentAngleTags && input.recentAngleTags.length > 0
      ? `\nRECENTLY COVERED ANGLES (DO NOT REPEAT OR PARAPHRASE THESE):\n- ${input.recentAngleTags.slice(0, 25).join("\n- ")}`
      : "";

  const feedbackBlock = [
    input.likedAngles && input.likedAngles.length > 0
      ? `USER WANTS MORE LIKE: ${input.likedAngles.slice(0, 8).join("; ")}`
      : "",
    input.dislikedAngles && input.dislikedAngles.length > 0
      ? `USER WANTS LESS LIKE: ${input.dislikedAngles.slice(0, 8).join("; ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const prompt = `You are the Editorial Showrunner for Channel92, an endless personalized simulated-internet feed.
Plan ${input.count} wildly distinct, scroll-stopping post briefs for this channel:

CHANNEL: ${input.channelName}
${input.channelDescription ? `DESCRIPTION: ${input.channelDescription}` : ""}
INTERESTS: ${input.interests.join(", ")}
ALLOWED FORMATS: ${formats.join(", ")} (distribute evenly across allowed formats)
AVAILABLE ARCHETYPES (do not repeat an archetype inside this batch): ${POST_ARCHETYPES.join(", ")}
${input.activeNudge ? `CURRENT USER NUDGE (prioritize this angle): ${input.activeNudge}` : ""}
${feedbackBlock ? `\n${feedbackBlock}` : ""}
${recentBlock}
${sourceBlock}

For each brief:
- Pick a hyper-specific, non-obvious sub-angle (never generic "Let's discuss X" intros).
- Create a genuine 'tensionHook' — a debatable claim, surprising paradox, or thorny observation that guarantees lively disagreement in the comments.
- Keep 'angleTag' a crisp 3-7 word fingerprint for future deduplication.
- Suggest a realistic 'targetCommunity' (e.g. "r/urbanplanning", "/lit/", "indie-audio twitter", "Substack: Signal & Static").`;

  const { output } = await generateText({
    model: getPlannerModel(),
    temperature: 0.95,
    output: Output.object({ schema: PlanOutputSchema }),
    prompt,
  });

  // Normalize formats against allowedFormats in case a cheap model drifts
  return output.briefs.slice(0, input.count).map((brief, idx) => ({
    ...brief,
    format: formats.includes(brief.format)
      ? brief.format
      : formats[idx % formats.length]!,
  }));
}
