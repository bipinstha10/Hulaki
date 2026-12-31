import type { YOUTUBE_CATEGORIES } from "../../src/constants/youtube";
import type { Post, PostStatus, Service } from "../../src/models/post";
import type { Language, YoutubeType } from "../../src/models/video";

export const SERVICE_NAMES: Record<Service, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
};

export const LANGUAGE_NAMES: Record<Language, string> = {
  nepali: "Nepali",
  english: "English",
  both: "Nepali and English",
};

const STATUS_NAMES: Record<PostStatus, string> = {
  pending: "Not sent",
  sending: "Sending…",
  sent: "In Buffer",
  failed: "Failed",
};

export function nameStatus({ status, mode }: Post) {
  return status === "sent" && mode === "queue" ? "Added to queue" : STATUS_NAMES[status];
}

export const YOUTUBE_TYPE_NAMES: Record<YoutubeType, string> = {
  short: "Short",
  regular: "Regular video",
};

export const CATEGORY_NAMES: Record<(typeof YOUTUBE_CATEGORIES)[number], string> = {
  "1": "Film & Animation",
  "2": "Autos & Vehicles",
  "10": "Music",
  "15": "Pets & Animals",
  "17": "Sports",
  "19": "Travel & Events",
  "20": "Gaming",
  "22": "People & Blogs",
  "23": "Comedy",
  "24": "Entertainment",
  "25": "News & Politics",
  "26": "Howto & Style",
  "27": "Education",
  "28": "Science & Technology",
  "29": "Nonprofits & Activism",
};
