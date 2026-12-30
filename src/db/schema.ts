import {
  bigint,
  boolean,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { DEFAULT_YOUTUBE_CATEGORY } from "../constants/youtube.js";
import { POST_MODES, POST_STATUSES, SERVICES } from "../models/post.js";
import { LANGUAGES, YOUTUBE_TYPES } from "../models/video.js";

export const language = pgEnum("language", LANGUAGES);
export const youtubeType = pgEnum("youtube_type", YOUTUBE_TYPES);
export const service = pgEnum("service", SERVICES);
export const postStatus = pgEnum("post_status", POST_STATUSES);
export const postMode = pgEnum("post_mode", POST_MODES);

export const videos = pgTable("videos", {
  id: uuid("id").primaryKey().defaultRandom(),
  originalName: text("original_name").notNull(),
  storedName: text("stored_name").notNull().unique(),
  size: bigint("size", { mode: "number" }).notNull(),
  story: text("story").notNull(),
  language: language("language").notNull(),
  title: text("title"),
  youtubeCategory: text("youtube_category")
    .notNull()
    .default(DEFAULT_YOUTUBE_CATEGORY),
  youtubeType: youtubeType("youtube_type").notNull().default("short"),
  madeForKids: boolean("made_for_kids").notNull().default(false),
  aiGenerated: boolean("ai_generated").notNull().default(false),
  bufferAssetId: text("buffer_asset_id"),
  assetUploadedAt: timestamp("asset_uploaded_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    service: service("service").notNull(),
    caption: text("caption").notNull().default(""),
    status: postStatus("status").notNull().default("pending"),
    mode: postMode("mode"),
    bufferPostId: text("buffer_post_id"),
    error: text("error"),
  },
  (table) => [
    unique("posts_video_id_service_unique").on(table.videoId, table.service),
  ],
);

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
