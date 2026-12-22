import { NextResponse } from "next/server";
import { and, channels, eq, feedFeedback, feedItems, getDb } from "@channel92/db";
import { FeedbackSignalSchema } from "@channel92/shared";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";

const BodySchema = z.object({
  signal: FeedbackSignalSchema,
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
  const body = await request.json().catch(() => null);
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid feedback signal" }, { status: 400 });
  }

  const db = getDb();
  const [item] = await db
    .select({ id: feedItems.id })
    .from(feedItems)
    .innerJoin(channels, eq(feedItems.channelId, channels.id))
    .where(and(eq(feedItems.id, id), eq(channels.userId, user.id)))
    .limit(1);

  if (!item) {
    return NextResponse.json({ error: "Feed item not found" }, { status: 404 });
  }

  await db.insert(feedFeedback).values({
    feedItemId: item.id,
    userId: user.id,
    signal: parsed.data.signal,
  });

  if (parsed.data.signal === "seen") {
    await db
      .update(feedItems)
      .set({ isSeen: true })
      .where(eq(feedItems.id, item.id));
  }

  return NextResponse.json({ ok: true });
}
