import type { ContentFormat } from "@channel92/shared";

/**
 * Verified live Vercel AI Gateway language models (ultra-low cost tier).
 * Override via AI_GATEWAY_PLANNER_MODEL and AI_GATEWAY_WRITER_MODELS (comma-separated).
 */
export const DEFAULT_PLANNER_MODEL = "google/gemini-2.5-flash-lite";

export const DEFAULT_WRITER_POOL = [
  "anthropic/claude-haiku-5.5",
  "google/gemini-2.5-flash-lite",
  "openai/gpt-5-nano",
  "deepseek/deepseek-v4-flash",
] as const;

export function getPlannerModel(): string {
  return process.env.AI_GATEWAY_PLANNER_MODEL?.trim() || DEFAULT_PLANNER_MODEL;
}

export function getWriterModelPool(): string[] {
  const custom = process.env.AI_GATEWAY_WRITER_MODELS?.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (custom && custom.length > 0) {
    return custom;
  }
  return [...DEFAULT_WRITER_POOL];
}

/**
 * Rotates across distinct model families (Anthropic, Google, OpenAI, DeepSeek)
 * so cheap generations retain natural stylistic variety across a feed wave.
 */
export function selectWriterModel(index: number, format: ContentFormat): {
  primary: string;
  fallbacks: string[];
} {
  const pool = getWriterModelPool();
  const formatOffset =
    format === "blog" ? 0 : format === "reddit" ? 1 : format === "tweet" ? 2 : 3;
  const pickedIdx = (index + formatOffset) % pool.length;
  const primary = pool[pickedIdx] ?? DEFAULT_PLANNER_MODEL;
  const fallbacks = pool.filter((m) => m !== primary).slice(0, 2);
  return { primary, fallbacks };
}
