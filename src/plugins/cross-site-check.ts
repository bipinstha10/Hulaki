import type { FastifyInstance, FastifyRequest } from "fastify";
import { READ_ONLY_METHODS } from "../constants/http.js";
import { MESSAGES } from "../constants/messages.js";

function isSameSite(request: FastifyRequest) {
  const fetchSite = request.headers["sec-fetch-site"];

  if (fetchSite !== undefined) {
    return fetchSite === "same-origin";
  }

  const { origin } = request.headers;

  return origin !== undefined && URL.canParse(origin) && new URL(origin).host === request.host;
}

export function addCrossSiteCheck(app: FastifyInstance) {
  app.addHook("onRequest", async (request, reply) => {
    if (!READ_ONLY_METHODS.includes(request.method) && !isSameSite(request)) {
      return reply.code(403).send({ error: MESSAGES.crossSiteBlocked });
    }
  });
}
