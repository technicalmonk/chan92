import { NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import {
  and,
  bookmarks,
  channels,
  desc,
  eq,
  feedItems,
  getDb,
  inArray,
  lt,
  sql,
} from "@channel92/db";
import { ContentFormatSchema } from "@channel92/shared";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { generateAndStoreWave, serializeFeedItem } from "@/lib/feed-service";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();

  const [channel] = await db
    .select()
    .from(channels)
    .where(and(eq(channels.id, id), eq(channels.userId, user.id)))
    .limit(1);

  if (!channel) {
    return NextResponse.json({ error: "Channel not found" }, { status: 404 });
  }

  const url = new URL(request.url);
  const cursorParam = url.searchParams.get("cursor");
  const formatParam = url.searchParams.get("format");
  const limitParam = Number(url.searchParams.get("limit") ?? "12");
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(limitParam, 1), 30)
    : 12;

  const conditions = [eq(feedItems.channelId, channel.id)];
  if (formatParam) {
    const parsedFmt = ContentFormatSchema.safeParse(formatParam);
    if (parsedFmt.success) {
      conditions.push(eq(feedItems.format, parsedFmt.data));
    }
  }
  if (cursorParam) {
    const cursorDate = new Date(cursorParam);
    if (!Number.isNaN(cursorDate.getTime())) {
      conditions.push(lt(feedItems.createdAt, cursorDate));
    }
  }

  const rows = await db
    .select()
    .from(feedItems)
    .where(and(...conditions))
    .orderBy(desc(feedItems.createdAt))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore
    ? pageRows[pageRows.length - 1]?.createdAt.toISOString() ?? null
    : null;

  const itemIds = pageRows.map((r) => r.id);
  const bookmarkedSet = new Set<string>();
  if (itemIds.length > 0) {
    const bmRows = await db
      .select({ feedItemId: bookmarks.feedItemId })
      .from(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, user.id),
          inArray(bookmarks.feedItemId, itemIds)
        )
      );
    for (const bm of bmRows) {
      bookmarkedSet.add(bm.feedItemId);
    }
  }

  const activeFormat =
    formatParam && ContentFormatSchema.safeParse(formatParam).success
      ? (formatParam as "reddit" | "chan" | "tweet" | "blog")
      : undefined;

  const unseenConditions = [
    eq(feedItems.channelId, channel.id),
    eq(feedItems.isSeen, false),
  ];
  if (activeFormat) {
    unseenConditions.push(eq(feedItems.format, activeFormat));
  }

  const [unseenRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(feedItems)
    .where(and(...unseenConditions));

  const unseenRemaining = Number(unseenRow?.count ?? 0);
  let refillTriggered = false;

  if (unseenRemaining > 0 && unseenRemaining < 4) {
    refillTriggered = true;
    waitUntil(
      generateAndStoreWave({
        channel,
        userId: user.id,
        count: 4,
        forcedFormat: activeFormat,
      }).catch((err) => {
        console.warn("[Channel92] Background refill failed:", err);
      })
    );
  }

  return NextResponse.json({
    items: pageRows.map((r) => serializeFeedItem(r, bookmarkedSet.has(r.id))),
    nextCursor,
    unseenRemaining,
    refillTriggered,
  });
}
