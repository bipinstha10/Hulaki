import { desc, eq } from "drizzle-orm";
import type { Database } from "../db/client.js";
import { posts, videos } from "../db/schema.js";
import type { VideoRepository } from "../interfaces/video-repository.js";
import { SERVICES } from "../models/post.js";
import type { NewVideo, VideoWithPosts } from "../models/video.js";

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
}
