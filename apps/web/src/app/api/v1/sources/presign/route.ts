import { NextResponse } from "next/server";
import { and, channelSources, channels, eq, getDb, sources } from "@channel92/db";
import { PresignSourceInputSchema } from "@channel92/shared";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getSourcesStorage } from "@/lib/storage";

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = PresignSourceInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid presign request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const safeName = parsed.data.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storageKey = `users/${user.id}/${crypto.randomUUID()}-${safeName}`;

  const db = getDb();
  const [created] = await db
    .insert(sources)
    .values({
      userId: user.id,
      title: parsed.data.title ?? parsed.data.filename.replace(/\.[^.]+$/, ""),
      author: parsed.data.author ?? null,
      sourceType: parsed.data.sourceType,
      storageKey,
      status: "pending_upload",
    })
    .returning();

  if (!created) {
    return NextResponse.json({ error: "Failed to create source record" }, { status: 500 });
  }

  if (parsed.data.channelId) {
    const [ch] = await db
      .select({ id: channels.id })
      .from(channels)
      .where(
        and(eq(channels.id, parsed.data.channelId), eq(channels.userId, user.id))
      )
      .limit(1);

    if (ch) {
      await db.insert(channelSources).values({
        channelId: ch.id,
        sourceId: created.id,
      });
    }
  }

  const storage = getSourcesStorage();
  const signed = await storage.signedUploadUrl(storageKey, {
    expiresIn: 900,
    contentType: parsed.data.contentType,
  });

  return NextResponse.json(
    {
      source: {
        id: created.id,
        userId: created.userId,
        title: created.title,
        author: created.author,
        sourceType: created.sourceType,
        storageKey: created.storageKey,
        sourceUrl: created.sourceUrl,
        status: created.status,
        chunkCount: created.chunkCount,
        createdAt: created.createdAt.toISOString(),
      },
      uploadUrl: signed.url,
      method: signed.method,
      storageKey,
    },
    { status: 201 }
  );
}
