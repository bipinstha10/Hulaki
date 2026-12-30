import type { MultipartFile } from "@fastify/multipart";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { MESSAGES } from "../constants/messages.js";
import { LANGUAGES } from "../models/video.js";
import type { VideoService } from "../services/video-service.js";

const detailsSchema = z.object({
  story: z.string().trim().min(1),
  language: z.enum(LANGUAGES),
});

function readField(upload: MultipartFile, name: string) {
  const field = upload.fields[name];

  return field && "value" in field ? field.value : undefined;
}

export function addVideoRoutes(app: FastifyInstance, videoService: VideoService) {
  app.post("/api/videos", async (request, reply) => {
    const upload = await request.file();

    if (!upload) {
      return reply.code(400).send({ error: MESSAGES.missingVideo });
    }

    const details = detailsSchema.safeParse({
      story: readField(upload, "story"),
      language: readField(upload, "language"),
    });

    if (!details.success) {
      return reply.code(400).send({ error: MESSAGES.missingDetails });
    }

    const video = await videoService.upload({
      ...details.data,
      originalName: upload.filename,
      content: upload.file,
    });

    return reply.code(201).send(video);
  });
}
