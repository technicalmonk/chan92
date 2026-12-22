import { NextResponse } from "next/server";
import { expandFeedThread } from "@channel92/ai";
import {
  and,
  bookmarks,
  channels,
  eq,
  feedItems,
  getDb,
} from "@channel92/db";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { serializeFeedItem } from "@/lib/feed-service";

const UuidSchema = z.string().uuid();

const BodySchema = z.object({
  nudge: z.string().trim().max(300).optional(),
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

  const body = await request.json().catch(() => ({}));
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid expand parameters", details: parsed.error.flatten() },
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
  const nudge = parsed.data.nudge && parsed.data.nudge.length > 0
    ? parsed.data.nudge
    : undefined;

  try {
    const expanded = await expandFeedThread({
      channelName: row.channel.name,
      interests: row.channel.interests,
      vibeConfig: row.channel.vibeConfig,
      payload: row.feedItem.payload,
      nudge,
    });

    const [updated] = await db
      .update(feedItems)
      .set({ payload: expanded.payload })
      .where(eq(feedItems.id, row.feedItem.id))
      .returning();

    if (!updated) {
      throw new Error("Failed to persist expanded thread");
    }

    const [bm] = await db
      .select({ id: bookmarks.id })
      .from(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, user.id),
          eq(bookmarks.feedItemId, updated.id)
        )
      )
      .limit(1);

    metric("channel92.expand.duration_ms", Date.now() - startedAt, {
      status: "ok",
      format: row.feedItem.format,
    });
    metric("channel92.expand.added_count", expanded.addedCount, {
      format: row.feedItem.format,
    });

    return NextResponse.json({
      item: serializeFeedItem(updated, Boolean(bm)),
      addedCount: expanded.addedCount,
    });
  } catch (err) {
    metric("channel92.expand.duration_ms", Date.now() - startedAt, {
      status: "error",
      format: row.feedItem.format,
    });
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to expand thread",
      },
      { status: 502 }
    );
  }
}
