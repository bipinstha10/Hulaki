import type { FastifyError, FastifyInstance } from "fastify";
import { MESSAGES } from "../constants/messages.js";
import { UnsupportedVideoError, VideoTooLargeError } from "../models/errors.js";

export function addErrorHandler(app: FastifyInstance) {
  app.setErrorHandler<FastifyError>(async (error, request, reply) => {
    if (error instanceof UnsupportedVideoError) {
      return reply.code(415).send({ error: MESSAGES.unsupportedVideo });
    }

    if (error instanceof VideoTooLargeError) {
      return reply.code(413).send({ error: MESSAGES.videoTooLarge });
    }

    if (error.statusCode && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ error: MESSAGES.invalidRequest });
    }

    request.log.error(error);

    return reply.code(500).send({ error: MESSAGES.serverError });
  });
}
