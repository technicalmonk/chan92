import { NextResponse } from "next/server";
import { remixFeedItem } from "@channel92/ai";
import { and, channels, eq, feedItems, getDb } from "@channel92/db";
import { ContentFormatSchema } from "@channel92/shared";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { serializeFeedItem } from "@/lib/feed-service";

const UuidSchema = z.string().uuid();

const BodySchema = z.object({
  targetFormat: ContentFormatSchema,
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Feed item not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid remix parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  const [row] = await db
    .select({
      feedItem: feedItems,
      channel: channels,
    })
    .from(feedItems)
    .innerJoin(channels, eq(feedItems.channelId, channels.id))
    .where(and(eq(feedItems.id, id), eq(channels.userId, user.id)))
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "Feed item not found" }, { status: 404 });
  }

  const startedAt = Date.now();

  try {
    const remixed = await remixFeedItem({
      channelName: row.channel.name,
      interests: row.channel.interests,
      vibeConfig: row.channel.vibeConfig,
      sourcePayload: row.feedItem.payload,
      targetFormat: parsed.data.targetFormat,
    });

    const [inserted] = await db
      .insert(feedItems)
      .values({
        channelId: row.channel.id,
        format: remixed.payload.format,
        angleTag: remixed.angleTag,
        archetype: "Format Remix",
        payload: remixed.payload,
        sourceChunkIds: row.feedItem.sourceChunkIds,
        modelUsed: remixed.modelUsed,
        isSeen: false,
      })
      .returning();

    if (!inserted) {
      throw new Error("Failed to persist remixed feed item");
    }

    metric("channel92.remix.duration_ms", Date.now() - startedAt, {
      status: "ok",
      source_format: row.feedItem.format,
      target_format: parsed.data.targetFormat,
    });
    metric("channel92.remix.count", 1, {
      status: "ok",
      target_format: parsed.data.targetFormat,
    });

    return NextResponse.json(
      { item: serializeFeedItem(inserted, false) },
      { status: 201 }
    );
  } catch (err) {
    metric("channel92.remix.duration_ms", Date.now() - startedAt, {
      status: "error",
      source_format: row.feedItem.format,
      target_format: parsed.data.targetFormat,
    });
    metric("channel92.remix.count", 1, {
      status: "error",
      target_format: parsed.data.targetFormat,
    });
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to remix feed item",
      },
      { status: 502 }
    );
  }
}
