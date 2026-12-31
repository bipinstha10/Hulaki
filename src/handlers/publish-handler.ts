import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { MESSAGES } from "../constants/messages.js";
import { POST_MODES, SERVICES } from "../models/post.js";
import type { PublishService } from "../services/publish-service.js";
import { readId } from "./read-id.js";

const draftsSchema = z.strictObject({
  services: z.array(z.enum(SERVICES)).min(1),
  mode: z.enum(POST_MODES).default("draft"),
});

interface PublishRouteOptions {
  publishService: PublishService;
}

export function addPublishRoutes(app: FastifyInstance, { publishService }: PublishRouteOptions) {
  app.post("/api/videos/:id/buffer-upload", async (request) => ({
    assetId: await publishService.uploadVideo(readId(request.params)),
  }));

  app.post("/api/videos/:id/drafts", async (request, reply) => {
    const id = readId(request.params);
    const choice = draftsSchema.safeParse(request.body);

    if (!choice.success) {
      const isChannelProblem = choice.error.issues.some(({ path }) => path[0] === "services");

      return reply
        .code(400)
        .send({ error: isChannelProblem ? MESSAGES.missingChannels : MESSAGES.invalidRequest });
    }

    const { services, mode } = choice.data;

    return publishService.sendPosts(id, services, mode, (error) => request.log.error(error));
  });
}
