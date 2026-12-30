import type { MultipartFile } from "@fastify/multipart";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { MESSAGES } from "../constants/messages.js";
import { VideoNotFoundError } from "../models/errors.js";
import { LANGUAGES } from "../models/video.js";
import type { VideoService } from "../services/video-service.js";

const detailsSchema = z.object({
  story: z.string().trim().min(1),
  language: z.enum(LANGUAGES),
});

const paramsSchema = z.object({ id: z.uuid() });

function readField(upload: MultipartFile, name: string) {
  const field = upload.fields[name];

  return field && "value" in field ? field.value : undefined;
}

function readId(params: unknown) {
  const result = paramsSchema.safeParse(params);

  if (!result.success) {
    throw new VideoNotFoundError();
  }

  return result.data.id;
}

interface VideoRouteOptions {
  videoService: VideoService;
  mediaDir: string;
}

export function addVideoRoutes(app: FastifyInstance, options: VideoRouteOptions) {
  const { videoService, mediaDir } = options;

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

  app.get("/api/videos", async () => videoService.list());

  app.get("/api/videos/:id", async (request) => videoService.find(readId(request.params)));

  app.get("/api/videos/:id/file", async (request, reply) => {
    const video = await videoService.find(readId(request.params));

    return reply.sendFile(video.storedName, mediaDir);
  });
}
