import { NextResponse } from "next/server";
import { asc, channels, eq, getDb, sql } from "@channel92/db";
import { CreateChannelInputSchema } from "@channel92/shared";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { generateAndStoreWave, serializeChannel } from "@/lib/feed-service";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(channels)
    .where(eq(channels.userId, user.id))
    .orderBy(asc(channels.channelNumber));

  return NextResponse.json({
    channels: rows.map(serializeChannel),
  });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateChannelInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid channel input", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  const [maxRow] = await db
    .select({ maxNum: sql<number>`coalesce(max(${channels.channelNumber}), 0)` })
    .from(channels)
    .where(eq(channels.userId, user.id));

  const nextChannelNumber = Number(maxRow?.maxNum ?? 0) + 1;

  const [created] = await db
    .insert(channels)
    .values({
      userId: user.id,
      channelNumber: nextChannelNumber,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      interests: parsed.data.interests,
      enabledFormats: parsed.data.enabledFormats,
      vibeConfig: parsed.data.vibeConfig ?? {
        tone: 45,
        depth: 55,
        friction: 70,
      },
      activeNudge: parsed.data.activeNudge ?? null,
    })
    .returning();

  if (!created) {
    return NextResponse.json({ error: "Failed to create channel" }, { status: 500 });
  }

  let seededCount = 0;
  try {
    const primaryPlanet = created.enabledFormats[0] ?? "reddit";
    const seeded = await generateAndStoreWave({
      channel: created,
      userId: user.id,
      count: 4,
      forcedFormat: primaryPlanet,
    });
    seededCount = seeded.length;
  } catch (err) {
    console.warn("[Channel92] Initial channel seed skipped or failed:", err);
  }

  return NextResponse.json(
    {
      channel: serializeChannel(created),
      seededCount,
    },
    { status: 201 }
  );
}
