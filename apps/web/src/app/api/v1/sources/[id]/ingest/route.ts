import { NextResponse } from "next/server";
import { and, eq, getDb, sourceChunks, sources } from "@channel92/db";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getSourcesStorage } from "@/lib/storage";
import {
  chunkText,
  extractTextFromBuffer,
  type BufferSourceType,
} from "@/lib/text-extractor";

const MAX_FILE_CHUNKS = 120;

const SourceIdSchema = z.string().uuid();
const BufferSourceTypeSchema = z.enum(["pdf", "epub", "txt", "md"]);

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

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const startedAt = performance.now();
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!SourceIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid source ID" }, { status: 400 });
  }

  const db = getDb();
  const [source] = await db
    .select()
    .from(sources)
    .where(and(eq(sources.id, id), eq(sources.userId, user.id)))
    .limit(1);

  if (!source) {
    return NextResponse.json({ error: "Source not found" }, { status: 404 });
  }

  const parsedType = BufferSourceTypeSchema.safeParse(source.sourceType);
  if (!parsedType.success) {
    return NextResponse.json(
      { error: `Source type "${source.sourceType}" cannot be ingested from storage` },
      { status: 400 }
    );
  }

  if (!source.storageKey) {
    return NextResponse.json(
      { error: "Source has no uploaded file key to ingest" },
      { status: 400 }
    );
  }

  const sourceType: BufferSourceType = parsedType.data;

  await db
    .update(sources)
    .set({ status: "processing" })
    .where(and(eq(sources.id, source.id), eq(sources.userId, user.id)));

  try {
    const storage = getSourcesStorage();
    const storedFile = await storage.download(source.storageKey);
    const bytes = new Uint8Array(await storedFile.arrayBuffer());

    const extractedText = extractTextFromBuffer(bytes, sourceType);
    const chunks = chunkText(extractedText).slice(0, MAX_FILE_CHUNKS);

    if (chunks.length === 0) {
      throw new Error("No readable text chunks could be extracted from this file.");
    }

    await db.delete(sourceChunks).where(eq(sourceChunks.sourceId, source.id));

    await db.insert(sourceChunks).values(
      chunks.map((chunk) => ({
        sourceId: source.id,
        chunkIndex: chunk.chunkIndex,
        chapterTitle: chunk.chapterTitle,
        content: chunk.content,
        tokenCount: chunk.tokenCount,
      }))
    );

    const [updated] = await db
      .update(sources)
      .set({
        status: "ready",
        chunkCount: chunks.length,
      })
      .where(and(eq(sources.id, source.id), eq(sources.userId, user.id)))
      .returning();

    metric("channel92.sources.ingest", 1, { sourceType, outcome: "success" });
    metric("channel92.sources.ingest.duration_ms", performance.now() - startedAt, {
      sourceType,
      outcome: "success",
    });

    return NextResponse.json({
      source: serializeSource(updated ?? { ...source, status: "ready", chunkCount: chunks.length }),
      chunkCount: chunks.length,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to ingest uploaded source";

    await db
      .update(sources)
      .set({ status: "failed" })
      .where(and(eq(sources.id, source.id), eq(sources.userId, user.id)));

    metric("channel92.sources.ingest", 1, { sourceType, outcome: "error" });
    metric("channel92.sources.ingest.duration_ms", performance.now() - startedAt, {
      sourceType,
      outcome: "error",
    });

    return NextResponse.json({ error: message }, { status: 422 });
  }
}
