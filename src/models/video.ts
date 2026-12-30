export const LANGUAGES = ["nepali", "english", "both"] as const;
export const YOUTUBE_TYPES = ["short", "regular"] as const;

export type Language = (typeof LANGUAGES)[number];
export type YoutubeType = (typeof YOUTUBE_TYPES)[number];
