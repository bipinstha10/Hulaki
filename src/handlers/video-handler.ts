import type { FastifyInstance } from "fastify";
import { MESSAGES } from "../constants/messages.js";
import type { VideoService } from "../services/video-service.js";

export function addVideoRoutes(app: FastifyInstance, videoService: VideoService) {
  app.post("/api/videos", async (request, reply) => {
    const upload = await request.file();

    if (!upload) {
      return reply.code(400).send({ error: MESSAGES.missingVideo });
    }

    const video = await videoService.upload({
      originalName: upload.filename,
      content: upload.file,
    });

    return reply.code(201).send(video);
  });
}
