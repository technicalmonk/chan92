import type {
  Channel,
  ContentFormat,
  CreateChannelInput,
  FeedbackSignal,
  FeedItem,
  GenerateBatchInput,
  PresignSourceInput,
  Source,
  UpdateChannelInput,
} from "@channel92/shared";

export interface ApiClientConfig {
  baseUrl: string;
  getToken?: () => Promise<string | null>;
}

export interface FeedPageResponse {
  items: FeedItem[];
  nextCursor: string | null;
  unseenRemaining: number;
  refillTriggered: boolean;
}

export interface PresignSourceResponse {
  source: Source;
  uploadUrl: string;
  storageKey: string;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function createApiClient(config: ApiClientConfig) {
  const base = config.baseUrl.replace(/\/$/, "");

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = new Headers(init?.headers);
    if (!headers.has("Content-Type") && init?.body) {
      headers.set("Content-Type", "application/json");
    }

    if (config.getToken) {
      const token = await config.getToken();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
    }

    const res = await fetch(`${base}${path}`, {
      ...init,
      headers,
      credentials: config.getToken ? "omit" : "include",
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => res.statusText);
      throw new ApiError(res.status, errBody || `HTTP ${res.status}`);
    }

    if (res.status === 204) {
      return undefined as T;
    }
    return (await res.json()) as T;
  }

  return {
    listChannels: () => request<{ channels: Channel[] }>("/api/v1/channels"),
    createChannel: (input: CreateChannelInput) =>
      request<{ channel: Channel; seededCount: number }>("/api/v1/channels", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    updateChannel: (channelId: string, input: UpdateChannelInput) =>
      request<{ channel: Channel }>(`/api/v1/channels/${channelId}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
    deleteChannel: (channelId: string) =>
      request<void>(`/api/v1/channels/${channelId}`, { method: "DELETE" }),

    getChannelFeed: (
      channelId: string,
      opts?: { cursor?: string; format?: ContentFormat; limit?: number }
    ) => {
      const params = new URLSearchParams();
      if (opts?.cursor) params.set("cursor", opts.cursor);
      if (opts?.format) params.set("format", opts.format);
      if (opts?.limit) params.set("limit", String(opts.limit));
      const qs = params.toString();
      return request<FeedPageResponse>(
        `/api/v1/channels/${channelId}/feed${qs ? `?${qs}` : ""}`
      );
    },

    generateBatch: (channelId: string, input?: Partial<GenerateBatchInput>) =>
      request<{ items: FeedItem[] }>(`/api/v1/channels/${channelId}/generate`, {
        method: "POST",
        body: JSON.stringify(input ?? {}),
      }),

    sendFeedback: (feedItemId: string, signal: FeedbackSignal) =>
      request<{ ok: boolean }>(`/api/v1/feed-items/${feedItemId}/feedback`, {
        method: "POST",
        body: JSON.stringify({ signal }),
      }),

    listBookmarks: () => request<{ items: FeedItem[] }>("/api/v1/bookmarks"),
    toggleBookmark: (feedItemId: string) =>
      request<{ bookmarked: boolean }>("/api/v1/bookmarks", {
        method: "POST",
        body: JSON.stringify({ feedItemId }),
      }),

    listSources: () => request<{ sources: Source[] }>("/api/v1/sources"),
    presignSource: (input: PresignSourceInput) =>
      request<PresignSourceResponse>("/api/v1/sources/presign", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    ingestUrlSource: (input: { url: string; title?: string; channelId?: string }) =>
      request<{ source: Source; chunkCount: number }>("/api/v1/sources/url", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    ingestSource: (sourceId: string) =>
      request<{ source: Source; chunkCount: number }>(
        `/api/v1/sources/${sourceId}/ingest`,
        { method: "POST" }
      ),
    listChannelSources: (channelId: string) =>
      request<{ sources: Source[] }>(`/api/v1/channels/${channelId}/sources`),
    attachSourceToChannel: (channelId: string, sourceId: string) =>
      request<{ ok: boolean }>(`/api/v1/channels/${channelId}/sources`, {
        method: "POST",
        body: JSON.stringify({ sourceId }),
      }),
    detachSourceFromChannel: (channelId: string, sourceId: string) =>
      request<void>(
        `/api/v1/channels/${channelId}/sources?sourceId=${encodeURIComponent(sourceId)}`,
        { method: "DELETE" }
      ),

    expandFeedItem: (feedItemId: string, nudge?: string) =>
      request<{ item: FeedItem; addedCount: number }>(
        `/api/v1/feed-items/${feedItemId}/expand`,
        {
          method: "POST",
          body: JSON.stringify(nudge ? { nudge } : {}),
        }
      ),
    remixFeedItem: (feedItemId: string, targetFormat: ContentFormat) =>
      request<{ item: FeedItem }>(`/api/v1/feed-items/${feedItemId}/remix`, {
        method: "POST",
        body: JSON.stringify({ targetFormat }),
      }),
    getExportUrl: (feedItemId: string, format: "md" | "html" | "json" = "md") =>
      `${base}/api/v1/feed-items/${feedItemId}/export?format=${format}`,
  };
}
