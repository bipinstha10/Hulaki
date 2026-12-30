import type { FastifyError, FastifyInstance } from "fastify";
import { MESSAGES } from "../constants/messages.js";
import {
  PostNotAllowedError,
  PublisherError,
  UnsupportedVideoError,
  VideoNotFoundError,
  VideoTooLargeError,
} from "../models/errors.js";

export function addErrorHandler(app: FastifyInstance) {
  app.setErrorHandler<FastifyError>(async (error, request, reply) => {
    if (error instanceof UnsupportedVideoError) {
      return reply.code(415).send({ error: MESSAGES.unsupportedVideo });
    }

    if (error instanceof VideoTooLargeError) {
      return reply.code(413).send({ error: MESSAGES.videoTooLarge });
    }

    if (error instanceof VideoNotFoundError) {
      return reply.code(404).send({ error: MESSAGES.videoNotFound });
    }

    if (error instanceof PostNotAllowedError) {
      return reply.code(409).send({ error: error.message });
    }

    if (error instanceof PublisherError) {
      request.log.error(error);

      return reply.code(502).send({ error: error.message });
    }

    if (error.statusCode && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ error: MESSAGES.invalidRequest });
    }

    request.log.error(error);

    return reply.code(500).send({ error: MESSAGES.serverError });
  });
}
