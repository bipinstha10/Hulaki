import type { Service } from "../../../src/models/post";

export const PAGE_TITLE = "Hulaki: one video, delivered everywhere";

export const CAPTION_LANGUAGES = [
  { code: "ne", name: "नेपाली" },
  { code: "en", name: "English" },
] as const;

export type CaptionLanguage = (typeof CAPTION_LANGUAGES)[number]["code"];

interface Caption {
  title?: string;
  text: string;
  tags: string;
}

export const CAPTIONS: Record<CaptionLanguage, Record<Service, Caption>> = {
  ne: {
    youtube: {
      title: "कालो बिरालोले बाटो काट्यो, अब के होला?",
      text: "कालो बिरालोले बाटो काट्दा साँच्चै अशुभ हुन्छ? एउटा पुरानो डर र एउटा सानो बिरालोको कथा।",
      tags: "#नेपालीकथा #एनिमेसन #कालोबिरालो",
    },
    tiktok: {
      text: "कालो बिरालो देखेर तपाईं पनि रोकिनुहुन्छ?",
      tags: "#नेपालीकथा #कालोबिरालो #एनिमेसन",
    },
    instagram: {
      text: "सबैजना रोकिए। बिरालो भने आफ्नै बाटो लाग्यो।\n\nतपाईं भए के गर्नुहुन्थ्यो?",
      tags: "#नेपालीकथा #कालोबिरालो #एनिमेसन",
    },
  },
  en: {
    youtube: {
      title: "A black cat crossed the road. Now what?",
      text: "Is it really bad luck when a black cat crosses your path? A story about an old fear and one small cat.",
      tags: "#NepaliStory #Animation #BlackCat",
    },
    tiktok: {
      text: "Do you stop when you see a black cat too?",
      tags: "#NepaliStory #BlackCat #Animation",
    },
    instagram: {
      text: "Everyone stopped. The cat just kept walking.\n\nWhat would you have done?",
      tags: "#NepaliStory #BlackCat #Animation",
    },
  },
};

// The design shows these line breaks until a channel or language is chosen.
export const FIRST_CAPTION_TEXT =
  "\nकालो बिरालोले बाटो काट्दा साँच्चै अशुभ हुन्छ? एउटा पुरानो डर र\nएउटा सानो बिरालोको कथा।\n";

export const QUEUE_TIMES: Record<Service, string> = {
  youtube: "6:30 pm",
  tiktok: "7:00 pm",
  instagram: "8:15 pm",
};
