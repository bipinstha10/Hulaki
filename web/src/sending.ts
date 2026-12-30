import { MESSAGES } from "../../src/constants/messages";
import type { Post, Service } from "../../src/models/post";

const CHECK_BUFFER_FIRST: string[] = [MESSAGES.bufferResultUnknown, MESSAGES.sendingInterrupted];

export type ChannelChoices = Partial<Record<Service, boolean>>;

export function canSend({ status }: Post) {
  return status === "pending" || status === "failed";
}

export function isChosen(post: Post, choices: ChannelChoices) {
  const isSafeByDefault = !(post.error && CHECK_BUFFER_FIRST.includes(post.error));

  return canSend(post) && (choices[post.service] ?? isSafeByDefault);
}
