import { NextResponse } from "next/server";
import {
  and,
  channelSources,
  channels,
  eq,
  getDb,
  sourceChunks,
  sources,
} from "@channel92/db";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { chunkText, extractTextFromHtml } from "@/lib/text-extractor";

const MAX_URL_CHUNKS = 60;
const FETCH_TIMEOUT_MS = 10_000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;

const IngestUrlSchema = z.object({
  url: z
    .string()
    .trim()
    .url()
    .refine(
      (val) => {
        try {
          const parsed = new URL(val);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "URL must use http or https protocol" }
    ),
  title: z.string().trim().min(1).max(200).optional(),
  channelId: z.string().uuid().optional(),
});

function serializeSource(row: typeof sources.$inferSelect) {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    author: row.author,
    sourceType: row.sourceType,
    storageKey: row.storageKey,
    sourceUrl: row.sourceUrl,
    status: row.status,
    chunkCount: row.chunkCount,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function POST(request: Request) {
  const startedAt = performance.now();
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = IngestUrlSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid URL ingestion request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();

  // Verify channel ownership before fetching/creating if channelId was provided
  if (parsed.data.channelId) {
    const [ownedChannel] = await db
      .select({ id: channels.id })
      .from(channels)
      .where(
        and(
          eq(channels.id, parsed.data.channelId),
          eq(channels.userId, user.id)
        )
      )
      .limit(1);

    if (!ownedChannel) {
      return NextResponse.json({ error: "Channel not found" }, { status: 404 });
    }
  }

  let response: Response;
  try {
    response = await fetch(parsed.data.url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent": "Channel92Bot/1.0 (+https://channel92.app)",
        Accept: "text/html, text/plain;q=0.9, */*;q=0.1",
      },
    });
  } catch (err) {
    metric("channel92.sources.ingest", 1, { sourceType: "url", outcome: "fetch_error" });
    metric("channel92.sources.ingest.duration_ms", performance.now() - startedAt, {
      sourceType: "url",
      outcome: "fetch_error",
    });
    const message =
      err instanceof Error && err.name === "TimeoutError"
        ? "Timed out fetching URL after 10 seconds"
        : "Failed to fetch URL";
    return NextResponse.json({ error: message }, { status: 422 });
  }

  if (!response.ok) {
    metric("channel92.sources.ingest", 1, { sourceType: "url", outcome: "http_error" });
    return NextResponse.json(
      { error: `URL returned HTTP ${response.status}` },
      { status: 422 }
    );
  }

  const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
  const isHtml = contentType.includes("text/html");
  const isPlain = contentType.includes("text/plain");
  if (!isHtml && !isPlain) {
    metric("channel92.sources.ingest", 1, {
      sourceType: "url",
      outcome: "unsupported_content_type",
    });
    return NextResponse.json(
      {
        error: `Unsupported content-type "${contentType || "unknown"}". Expected text/html or text/plain.`,
      },
      { status: 422 }
    );
  }

  const contentLengthHeader = response.headers.get("content-length");
  if (contentLengthHeader && Number(contentLengthHeader) > MAX_RESPONSE_BYTES) {
    return NextResponse.json(
      { error: "URL content exceeds the 5 MB limit" },
      { status: 422 }
    );
  }

  const rawBody = await response.text();
  if (rawBody.length > MAX_RESPONSE_BYTES) {
    return NextResponse.json(
      { error: "URL content exceeds the 5 MB limit" },
      { status: 422 }
    );
  }

  const extracted = isHtml
    ? extractTextFromHtml(rawBody)
    : { title: null, text: rawBody.trim() };

  const chunks = chunkText(extracted.text).slice(0, MAX_URL_CHUNKS);
  if (chunks.length === 0) {
    metric("channel92.sources.ingest", 1, { sourceType: "url", outcome: "empty" });
    return NextResponse.json(
      { error: "No readable text content could be extracted from this URL" },
      { status: 422 }
    );
  }

  const fallbackTitle = new URL(parsed.data.url).hostname;
  const resolvedTitle = parsed.data.title ?? extracted.title ?? fallbackTitle;

  const [created] = await db
    .insert(sources)
    .values({
      userId: user.id,
      title: resolvedTitle.slice(0, 200),
      sourceType: "url",
      sourceUrl: parsed.data.url,
      status: "ready",
      chunkCount: chunks.length,
      metadata: {
        contentType,
        fetchedAt: new Date().toISOString(),
      },
    })
    .returning();

  if (!created) {
    return NextResponse.json(
      { error: "Failed to create source record" },
      { status: 500 }
    );
  }

  await db.insert(sourceChunks).values(
    chunks.map((chunk) => ({
      sourceId: created.id,
      chunkIndex: chunk.chunkIndex,
      chapterTitle: chunk.chapterTitle,
      content: chunk.content,
      tokenCount: chunk.tokenCount,
    }))
  );

  if (parsed.data.channelId) {
    await db
      .insert(channelSources)
      .values({
        channelId: parsed.data.channelId,
        sourceId: created.id,
      })
      .onConflictDoNothing();
  }

  metric("channel92.sources.ingest", 1, { sourceType: "url", outcome: "success" });
  metric("channel92.sources.ingest.duration_ms", performance.now() - startedAt, {
    sourceType: "url",
    outcome: "success",
  });

  return NextResponse.json(
    {
      source: serializeSource(created),
      chunkCount: chunks.length,
    },
    { status: 201 }
  );
}
