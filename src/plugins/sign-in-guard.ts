import type { FastifyInstance } from "fastify";
import { SESSION_COOKIE } from "../constants/auth.js";
import { MESSAGES } from "../constants/messages.js";
import type { AuthService } from "../services/auth-service.js";

declare module "fastify" {
  interface FastifyContextConfig {
    isPublic?: boolean;
  }
}

export function addSignInGuard(app: FastifyInstance, authService: AuthService) {
  app.addHook("onRequest", async (request, reply) => {
    if (request.routeOptions.config.isPublic) {
      return;
    }

    if (!(await authService.isSignedIn(request.cookies[SESSION_COOKIE]))) {
      return reply.code(401).send({ error: MESSAGES.signInRequired });
    }
  });
}
