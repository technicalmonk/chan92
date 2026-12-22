import { NextResponse } from "next/server";
import { and, channels, eq, getDb } from "@channel92/db";
import { GenerateBatchInputSchema } from "@channel92/shared";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { generateAndStoreWave } from "@/lib/feed-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = GenerateBatchInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid generation parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = getDb();
  const [channel] = await db
    .select()
    .from(channels)
    .where(and(eq(channels.id, id), eq(channels.userId, user.id)))
    .limit(1);

  if (!channel) {
    return NextResponse.json({ error: "Channel not found" }, { status: 404 });
  }

  try {
    const items = await generateAndStoreWave({
      channel,
      userId: user.id,
      count: parsed.data.count,
      forcedFormat: parsed.data.format,
      nudge: parsed.data.nudge,
    });

    return NextResponse.json({ items }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to generate content wave",
      },
      { status: 502 }
    );
  }
}
