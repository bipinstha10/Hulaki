import type { Publisher } from "../interfaces/publisher.js";

export class PublishService {
  constructor(private readonly publisher: Publisher) {}

  listChannels() {
    return this.publisher.listChannels();
  }
}
