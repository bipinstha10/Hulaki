CREATE TYPE "public"."language" AS ENUM('nepali', 'english', 'both');--> statement-breakpoint
CREATE TYPE "public"."post_mode" AS ENUM('draft', 'queue');--> statement-breakpoint
CREATE TYPE "public"."post_status" AS ENUM('pending', 'sending', 'sent', 'failed');--> statement-breakpoint
CREATE TYPE "public"."service" AS ENUM('youtube', 'tiktok', 'instagram');--> statement-breakpoint
CREATE TYPE "public"."youtube_type" AS ENUM('short', 'regular');--> statement-breakpoint
CREATE TABLE "posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"video_id" uuid NOT NULL,
	"service" "service" NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"status" "post_status" DEFAULT 'pending' NOT NULL,
	"mode" "post_mode",
	"buffer_post_id" text,
	"error" text,
	CONSTRAINT "posts_video_id_service_unique" UNIQUE("video_id","service")
);
--> statement-breakpoint
CREATE TABLE "videos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"original_name" text NOT NULL,
	"stored_name" text NOT NULL,
	"size" bigint NOT NULL,
	"story" text NOT NULL,
	"language" "language" NOT NULL,
	"title" text,
	"youtube_category" text DEFAULT '1' NOT NULL,
	"youtube_type" "youtube_type" DEFAULT 'short' NOT NULL,
	"made_for_kids" boolean DEFAULT false NOT NULL,
	"ai_generated" boolean DEFAULT false NOT NULL,
	"buffer_asset_id" text,
	"asset_uploaded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "videos_stored_name_unique" UNIQUE("stored_name")
);
--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;