import { NextResponse } from "next/server";
import {
  and,
  channelSources,
  channels,
  desc,
  eq,
  getDb,
  sources,
} from "@channel92/db";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/session";

const UuidSchema = z.string().uuid();
const AttachSourceBodySchema = z.object({
  sourceId: UuidSchema,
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

async function verifyChannelOwnership(channelId: string, userId: string) {
  const db = getDb();
  const [channel] = await db
    .select({ id: channels.id })
    .from(channels)
    .where(and(eq(channels.id, channelId), eq(channels.userId, userId)))
    .limit(1);
  return channel ?? null;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid channel ID" }, { status: 400 });
  }

  const ownedChannel = await verifyChannelOwnership(id, user.id);
  if (!ownedChannel) {
    return NextResponse.json({ error: "Channel not found" }, { status: 404 });
  }

  const db = getDb();
  const rows = await db
    .select({ source: sources })
    .from(channelSources)
    .innerJoin(sources, eq(channelSources.sourceId, sources.id))
    .where(
      and(eq(channelSources.channelId, id), eq(sources.userId, user.id))
    )
    .orderBy(desc(channelSources.createdAt));

  return NextResponse.json({
    sources: rows.map((row) => serializeSource(row.source)),
  });
}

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
    return NextResponse.json({ error: "Invalid channel ID" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = AttachSourceBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid source attachment request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const ownedChannel = await verifyChannelOwnership(id, user.id);
  if (!ownedChannel) {
    return NextResponse.json({ error: "Channel not found" }, { status: 404 });
  }

  const db = getDb();
  const [ownedSource] = await db
    .select({ id: sources.id })
    .from(sources)
    .where(
      and(eq(sources.id, parsed.data.sourceId), eq(sources.userId, user.id))
    )
    .limit(1);

  if (!ownedSource) {
    return NextResponse.json({ error: "Source not found" }, { status: 404 });
  }

  await db
    .insert(channelSources)
    .values({
      channelId: id,
      sourceId: ownedSource.id,
    })
    .onConflictDoNothing();

  return NextResponse.json({ ok: true }, { status: 201 });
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
  if (!UuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid channel ID" }, { status: 400 });
  }

  const ownedChannel = await verifyChannelOwnership(id, user.id);
  if (!ownedChannel) {
    return NextResponse.json({ error: "Channel not found" }, { status: 404 });
  }

  const url = new URL(request.url);
  let rawSourceId: unknown = url.searchParams.get("sourceId");
  if (!rawSourceId) {
    const body = await request.json().catch(() => null);
    if (body && typeof body === "object" && "sourceId" in body) {
      rawSourceId = (body as { sourceId?: unknown }).sourceId;
    }
  }

  const parsedSourceId = UuidSchema.safeParse(rawSourceId);
  if (!parsedSourceId.success) {
    return NextResponse.json(
      { error: "Valid sourceId query param or JSON body is required" },
      { status: 400 }
    );
  }

  const db = getDb();
  await db
    .delete(channelSources)
    .where(
      and(
        eq(channelSources.channelId, id),
        eq(channelSources.sourceId, parsedSourceId.data)
      )
    );

  return new NextResponse(null, { status: 204 });
}
