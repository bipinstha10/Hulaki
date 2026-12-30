import type { FastifyInstance } from "fastify";
import type { PublishService } from "../services/publish-service.js";
import { readId } from "./read-id.js";

interface PublishRouteOptions {
  publishService: PublishService;
}

export function addPublishRoutes(app: FastifyInstance, { publishService }: PublishRouteOptions) {
  app.post("/api/videos/:id/buffer-upload", async (request) => ({
    assetId: await publishService.uploadVideo(readId(request.params)),
  }));

  app.post("/api/videos/:id/drafts", async (request) =>
    publishService.createDrafts(readId(request.params), (error) => request.log.error(error)),
  );
}
