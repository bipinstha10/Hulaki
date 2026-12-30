import cookie from "@fastify/cookie";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import { MESSAGES } from "./constants/messages.js";
import { addAuthRoutes } from "./handlers/auth-handler.js";
import { addChannelRoutes } from "./handlers/channel-handler.js";
import { addErrorHandler } from "./handlers/error-handler.js";
import { addPublishRoutes } from "./handlers/publish-handler.js";
import { addVideoRoutes } from "./handlers/video-handler.js";
import { addCrossSiteCheck } from "./plugins/cross-site-check.js";
import { addSignInGuard } from "./plugins/sign-in-guard.js";
import type { AuthService } from "./services/auth-service.js";
import type { PublishService } from "./services/publish-service.js";
import type { VideoService } from "./services/video-service.js";

export interface AppOptions {
  authService: AuthService;
  videoService: VideoService;
  publishService: PublishService;
  mediaDir: string;
  username: string;
  secureCookie: boolean;
}

export async function buildApp(options: AppOptions) {
  const app = Fastify({ logger: true });

  await app.register(cookie);
  await app.register(multipart, { limits: { files: 1, fileSize: Infinity } });
  await app.register(fastifyStatic, { serve: false });
  addErrorHandler(app);
  addCrossSiteCheck(app);
  addSignInGuard(app, options.authService);

  app.setNotFoundHandler(async (_request, reply) =>
    reply.code(404).send({ error: MESSAGES.notFound }),
  );
  app.get("/health", { config: { isPublic: true } }, async () => ({ status: "ok" }));
  addAuthRoutes(app, options);
  addVideoRoutes(app, options);
  addChannelRoutes(app, options);
  addPublishRoutes(app, options);

  return app;
}
