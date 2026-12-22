import { NextResponse } from "next/server";
import { desc, eq, getDb, sources } from "@channel92/db";
import { getAuthenticatedUser } from "@/lib/auth/session";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(sources)
    .where(eq(sources.userId, user.id))
    .orderBy(desc(sources.createdAt));

  return NextResponse.json({
    sources: rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      title: r.title,
      author: r.author,
      sourceType: r.sourceType,
      storageKey: r.storageKey,
      sourceUrl: r.sourceUrl,
      status: r.status,
      chunkCount: r.chunkCount,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}
