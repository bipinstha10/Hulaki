import type { PostStatus, Service } from "../../src/models/post";
import type { Language } from "../../src/models/video";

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
