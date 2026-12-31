import { QUEUE_BLOCKED_SERVICES } from "../../src/constants/buffer";
import { MESSAGES } from "../../src/constants/messages";
import type { Post, Service } from "../../src/models/post";
import { SERVICE_NAMES } from "./labels";

const CHECK_BUFFER_FIRST: string[] = [MESSAGES.bufferResultUnknown, MESSAGES.sendingInterrupted];

export type ChannelChoices = Partial<Record<Service, boolean>>;

export function canSend({ status }: Post) {
  return status === "pending" || status === "failed";
}

export function isChosen(post: Post, choices: ChannelChoices) {
  const isSafeByDefault = !(post.error && CHECK_BUFFER_FIRST.includes(post.error));

  return canSend(post) && (choices[post.service] ?? isSafeByDefault);
}

export function canQueue(service: Service) {
  return !QUEUE_BLOCKED_SERVICES.includes(service);
}

function joinNames(services: Service[]) {
  return services.map((service) => SERVICE_NAMES[service]).join(" and ");
}

export function describeQueueing(chosen: Service[]) {
  const queued = chosen.filter(canQueue);
  const left = chosen.filter((service) => !canQueue(service));
  const question = `Add this video to the Buffer queue for ${joinNames(queued)}? Buffer will publish it at the next queue time, without another check.`;

  if (left.length === 0) {
    return question;
  }

  return `${question}\n\n${joinNames(left)} can't be queued right now and will not be sent.`;
}
