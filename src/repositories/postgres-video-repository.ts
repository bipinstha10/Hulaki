import { and, desc, eq, inArray } from "drizzle-orm";
import type { Database } from "../db/client.js";
import { posts, videos } from "../db/schema.js";
import type { VideoCheck, VideoRepository } from "../interfaces/video-repository.js";
import { SERVICES, type Post, type PostMode, type PostResult } from "../models/post.js";
import type { NewVideo, VideoChanges, VideoWithPosts } from "../models/video.js";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export class PostgresVideoRepository implements VideoRepository {
  constructor(private readonly database: Database) {}

  async create(newVideo: NewVideo): Promise<VideoWithPosts> {
    return this.database.transaction(async (transaction) => {
      const [video] = await transaction
        .insert(videos)
        .values(newVideo)
        .returning();

      if (!video) {
        throw new Error("The video was not saved");
      }

      const savedPosts = await transaction
        .insert(posts)
        .values(SERVICES.map((service) => ({ videoId: video.id, service })))
        .returning();

      return { ...video, posts: savedPosts };
    });
  }

  async list(): Promise<VideoWithPosts[]> {
    const allVideos = await this.database.select().from(videos).orderBy(desc(videos.createdAt));
    const allPosts = await this.database.select().from(posts).orderBy(posts.service);

    return allVideos.map((video) => ({
      ...video,
      posts: allPosts.filter((post) => post.videoId === video.id),
    }));
  }

  async findById(id: string): Promise<VideoWithPosts | null> {
    const [video] = await this.database
      .select()
      .from(videos)
      .where(eq(videos.id, id));

    if (!video) {
      return null;
    }

    const videoPosts = await this.database
      .select()
      .from(posts)
      .where(eq(posts.videoId, id))
      .orderBy(posts.service);

    return { ...video, posts: videoPosts };
  }

  async update(id: string, { details, captions }: VideoChanges, check?: VideoCheck): Promise<void> {
    await this.database.transaction(async (transaction) => {
      await this.checkLocked(transaction, id, check);

      if (Object.keys(details).length > 0) {
        await transaction.update(videos).set(details).where(eq(videos.id, id));
      }

      for (const service of SERVICES) {
        const caption = captions[service];

        if (caption !== undefined) {
          await transaction
            .update(posts)
            .set({ caption })
            .where(and(eq(posts.videoId, id), eq(posts.service, service)));
        }
      }
    });
  }

  async saveAsset(id: string, assetId: string, uploadedAt: Date): Promise<void> {
    await this.database
      .update(videos)
      .set({ bufferAssetId: assetId, assetUploadedAt: uploadedAt })
      .where(eq(videos.id, id));
  }

  async claimPosts(postIds: string[], mode: PostMode): Promise<Post[]> {
    return this.database
      .update(posts)
      .set({ status: "sending", mode, error: null })
      .where(and(inArray(posts.id, postIds), inArray(posts.status, ["pending", "failed"])))
      .returning();
  }

  async savePostResult(postId: string, result: PostResult): Promise<void> {
    await this.database.update(posts).set(result).where(eq(posts.id, postId));
  }

  async failInterruptedPosts(message: string): Promise<number> {
    const interrupted = await this.database
      .update(posts)
      .set({ status: "failed", error: message })
      .where(eq(posts.status, "sending"))
      .returning({ id: posts.id });

    return interrupted.length;
  }

  async delete(id: string, check?: VideoCheck): Promise<void> {
    await this.database.transaction(async (transaction) => {
      await this.checkLocked(transaction, id, check);
      await transaction.delete(videos).where(eq(videos.id, id));
    });
  }

  private async checkLocked(transaction: Transaction, id: string, check?: VideoCheck) {
    const videoPosts = await transaction
      .select()
      .from(posts)
      .where(eq(posts.videoId, id))
      .for("update");
    const [video] = await transaction.select().from(videos).where(eq(videos.id, id));

    if (video) {
      check?.({ ...video, posts: videoPosts });
    }
  }
}
