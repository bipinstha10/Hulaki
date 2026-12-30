import type { FastifyInstance } from "fastify";
import type { PublishService } from "../services/publish-service.js";

interface ChannelRouteOptions {
  publishService: PublishService;
}

export function addChannelRoutes(app: FastifyInstance, { publishService }: ChannelRouteOptions) {
  app.get("/api/channels", async () => publishService.listChannels());
}
