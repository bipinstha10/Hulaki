import type { YOUTUBE_CATEGORIES } from "../../src/constants/youtube";
import type { PostStatus, Service } from "../../src/models/post";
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

export const STATUS_NAMES: Record<PostStatus, string> = {
  pending: "Not sent",
  sending: "Sending…",
  sent: "In Buffer",
  failed: "Failed",
};

export const DELIVERY_STEPS = [
  { title: "Upload", text: "Add the video and your story notes." },
  { title: "Write", text: "Give it a title and a caption for each channel." },
  { title: "Choose", text: "Pick the channels it should go to." },
  { title: "Check", text: "Review the drafts in Buffer, then publish them there." },
];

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
