import { generateChannelWave } from "@channel92/ai";
import {
  and,
  channelSources,
  channels,
  desc,
  eq,
  feedFeedback,
  feedItems,
  generationJobs,
  getDb,
  inArray,
  sourceChunks,
  sources,
} from "@channel92/db";
import type { Channel, ContentFormat, FeedItem } from "@channel92/shared";
import { metric } from "@vercel/functions";

export function serializeChannel(row: typeof channels.$inferSelect): Channel {
  return {
    id: row.id,
    userId: row.userId,
    channelNumber: row.channelNumber,
    name: row.name,
    description: row.description,
    interests: row.interests,
    enabledFormats: row.enabledFormats,
    vibeConfig: row.vibeConfig,
    activeNudge: row.activeNudge,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function serializeFeedItem(
  row: typeof feedItems.$inferSelect,
  isBookmarked = false
): FeedItem {
  return {
    id: row.id,
    channelId: row.channelId,
    format: row.format,
    angleTag: row.angleTag,
    archetype: row.archetype,
    payload: row.payload,
    sourceChunkIds: row.sourceChunkIds,
    modelUsed: row.modelUsed,
    isSeen: row.isSeen,
    isBookmarked,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function generateAndStoreWave(params: {
  channel: typeof channels.$inferSelect;
  userId: string;
  count: number;
  forcedFormat?: ContentFormat;
  nudge?: string;
}): Promise<FeedItem[]> {
  const db = getDb();
  const startedAt = Date.now();

  // Prevent overlapping duplicate refill storms on the same channel
  const runningJobs = await db
    .select({ id: generationJobs.id })
    .from(generationJobs)
    .where(
      and(
        eq(generationJobs.channelId, params.channel.id),
        eq(generationJobs.status, "running")
      )
    )
    .limit(1);

  if (runningJobs.length > 0) {
    return [];
  }

  const [job] = await db
    .insert(generationJobs)
    .values({
      channelId: params.channel.id,
      status: "running",
      requestedCount: params.count,
    })
    .returning();

  try {
    const recentRows = await db
      .select({
        id: feedItems.id,
        angleTag: feedItems.angleTag,
      })
      .from(feedItems)
      .where(eq(feedItems.channelId, params.channel.id))
      .orderBy(desc(feedItems.createdAt))
      .limit(25);

    const recentIds = recentRows.map((r) => r.id);
    const angleById = new Map(recentRows.map((r) => [r.id, r.angleTag]));

    const likedAngles: string[] = [];
    const dislikedAngles: string[] = [];

    if (recentIds.length > 0) {
      const feedbackRows = await db
        .select({
          feedItemId: feedFeedback.feedItemId,
          signal: feedFeedback.signal,
        })
        .from(feedFeedback)
        .where(
          and(
            eq(feedFeedback.userId, params.userId),
            inArray(feedFeedback.feedItemId, recentIds)
          )
        );

      for (const fb of feedbackRows) {
        const tag = angleById.get(fb.feedItemId);
        if (!tag) continue;
        if (fb.signal === "like" || fb.signal === "more_like_this") {
          likedAngles.push(tag);
        } else if (fb.signal === "less_like_this") {
          dislikedAngles.push(tag);
        }
      }
    }

    // Pull sample source chunks attached to this channel, if any
    const attachedSources = await db
      .select({
        sourceId: sources.id,
        title: sources.title,
      })
      .from(channelSources)
      .innerJoin(sources, eq(channelSources.sourceId, sources.id))
      .where(eq(channelSources.channelId, params.channel.id))
      .limit(4);

    const sourceExcerpts: {
      sourceTitle: string;
      chapterTitle?: string | null;
      content: string;
    }[] = [];
    const usedChunkIds: string[] = [];

    if (attachedSources.length > 0) {
      const titleMap = new Map(attachedSources.map((s) => [s.sourceId, s.title]));
      const chunkRows = await db
        .select()
        .from(sourceChunks)
        .where(
          inArray(
            sourceChunks.sourceId,
            attachedSources.map((s) => s.sourceId)
          )
        )
        .limit(4);

      for (const ch of chunkRows) {
        usedChunkIds.push(ch.id);
        sourceExcerpts.push({
          sourceTitle: titleMap.get(ch.sourceId) ?? "Attached Source",
          chapterTitle: ch.chapterTitle,
          content: ch.content,
        });
      }
    }

    const drafts = await generateChannelWave({
      channelName: params.channel.name,
      channelDescription: params.channel.description,
      interests: params.channel.interests,
      enabledFormats: params.channel.enabledFormats,
      vibeConfig: params.channel.vibeConfig,
      activeNudge: params.nudge ?? params.channel.activeNudge,
      count: params.count,
      forcedFormat: params.forcedFormat,
      recentAngleTags: recentRows.map((r) => r.angleTag),
      likedAngles,
      dislikedAngles,
      sourceExcerpts,
    });

    if (drafts.length === 0) {
      throw new Error("No feed items were generated by AI Gateway");
    }

    const inserted = await db
      .insert(feedItems)
      .values(
        drafts.map((d) => ({
          channelId: params.channel.id,
          format: d.payload.format,
          angleTag: d.brief.angleTag,
          archetype: d.brief.archetype,
          payload: d.payload,
          sourceChunkIds: usedChunkIds,
          modelUsed: d.modelUsed,
          isSeen: false,
        }))
      )
      .returning();

    if (job) {
      await db
        .update(generationJobs)
        .set({
          status: "completed",
          generatedCount: inserted.length,
          completedAt: new Date(),
        })
        .where(eq(generationJobs.id, job.id));
    }

    metric("channel92.generation.duration_ms", Date.now() - startedAt, {
      status: "ok",
    });
    metric("channel92.generation.items", inserted.length, {
      status: "ok",
    });

    return inserted.map((row) => serializeFeedItem(row, false));
  } catch (err) {
    if (job) {
      await db
        .update(generationJobs)
        .set({
          status: "failed",
          errorMessage: err instanceof Error ? err.message : "Unknown error",
          completedAt: new Date(),
        })
        .where(eq(generationJobs.id, job.id));
    }
    metric("channel92.generation.duration_ms", Date.now() - startedAt, {
      status: "error",
    });
    throw err;
  }
}
