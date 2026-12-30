import cookie from "@fastify/cookie";
import Fastify from "fastify";
import { MESSAGES } from "./constants/messages.js";
import { addAuthRoutes } from "./handlers/auth-handler.js";
import { addCrossSiteCheck } from "./plugins/cross-site-check.js";
import { addSignInGuard } from "./plugins/sign-in-guard.js";
import type { AuthService } from "./services/auth-service.js";

export interface AppOptions {
  authService: AuthService;
  username: string;
  secureCookie: boolean;
}

export async function buildApp(options: AppOptions) {
  const app = Fastify({ logger: true });

  await app.register(cookie);
  addCrossSiteCheck(app);
  addSignInGuard(app, options.authService);

  app.setNotFoundHandler(async (_request, reply) =>
    reply.code(404).send({ error: MESSAGES.notFound }),
  );
  app.get("/health", { config: { isPublic: true } }, async () => ({ status: "ok" }));
  addAuthRoutes(app, options);

  return app;
}
