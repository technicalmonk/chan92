import { NextResponse } from "next/server";
import { and, channels, eq, getDb } from "@channel92/db";
import { UpdateChannelInputSchema } from "@channel92/shared";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { serializeChannel } from "@/lib/feed-service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = UpdateChannelInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  const [updated] = await db
    .update(channels)
    .set({
      ...parsed.data,
      updatedAt: new Date(),
    })
    .where(and(eq(channels.id, id), eq(channels.userId, user.id)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Channel not found" }, { status: 404 });
  }

  return NextResponse.json({ channel: serializeChannel(updated) });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const deleted = await db
    .delete(channels)
    .where(and(eq(channels.id, id), eq(channels.userId, user.id)))
    .returning({ id: channels.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Channel not found" }, { status: 404 });
  }

  return new NextResponse(null, { status: 204 });
}
