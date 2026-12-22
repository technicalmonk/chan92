import type { Channel, ContentFormat, FeedItem } from "@channel92/shared";

export interface PlanetViewProps {
  channel: Channel;
  items: FeedItem[];
  loading: boolean;
  generating: boolean;
  onGenerate: () => void;
  onBookmark: (id: string) => void;
  onFeedback: (id: string, signal: "more_like_this" | "less_like_this") => void;
  onExpand: (id: string) => Promise<void>;
  onRemix: (id: string, targetFormat: ContentFormat) => Promise<void>;
  getExportUrl: (id: string, format?: "md" | "html" | "json") => string;
}

export function slugifyChannel(name: string, maxLen = 20): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, maxLen);
  return cleaned || "channel92";
}
