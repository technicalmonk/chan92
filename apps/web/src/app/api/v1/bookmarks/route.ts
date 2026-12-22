import { NextResponse } from "next/server";
import {
  and,
  bookmarks,
  channels,
  desc,
  eq,
  feedItems,
  getDb,
} from "@channel92/db";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { serializeFeedItem } from "@/lib/feed-service";

const ToggleBookmarkSchema = z.object({
  feedItemId: z.string().uuid(),
});

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = await db
    .select({ item: feedItems })
    .from(bookmarks)
    .innerJoin(feedItems, eq(bookmarks.feedItemId, feedItems.id))
    .where(eq(bookmarks.userId, user.id))
    .orderBy(desc(bookmarks.createdAt))
    .limit(50);

  return NextResponse.json({
    items: rows.map((r) => serializeFeedItem(r.item, true)),
  });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ToggleBookmarkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid feedItemId" }, { status: 400 });
  }

  const db = getDb();
  const [owned] = await db
    .select({ id: feedItems.id })
    .from(feedItems)
    .innerJoin(channels, eq(feedItems.channelId, channels.id))
    .where(
      and(eq(feedItems.id, parsed.data.feedItemId), eq(channels.userId, user.id))
    )
    .limit(1);

  if (!owned) {
    return NextResponse.json({ error: "Feed item not found" }, { status: 404 });
  }

  const existing = await db
    .select({ id: bookmarks.id })
    .from(bookmarks)
    .where(
      and(
        eq(bookmarks.userId, user.id),
        eq(bookmarks.feedItemId, parsed.data.feedItemId)
      )
    )
    .limit(1);

  if (existing[0]) {
    await db.delete(bookmarks).where(eq(bookmarks.id, existing[0].id));
    return NextResponse.json({ bookmarked: false });
  }

  await db.insert(bookmarks).values({
    userId: user.id,
    feedItemId: parsed.data.feedItemId,
  });
  return NextResponse.json({ bookmarked: true });
}
