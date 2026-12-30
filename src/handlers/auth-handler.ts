import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { SESSION_COOKIE, SESSION_LIFETIME_SECONDS } from "../constants/auth.js";
import { MESSAGES } from "../constants/messages.js";
import type { AuthService } from "../services/auth-service.js";

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

interface AuthRouteOptions {
  authService: AuthService;
  username: string;
  secureCookie: boolean;
}

export function addAuthRoutes(app: FastifyInstance, options: AuthRouteOptions) {
  const { authService, username, secureCookie } = options;
  const cookieOptions = {
    path: "/",
    httpOnly: true,
    sameSite: "strict",
    secure: secureCookie,
  } as const;

  app.post("/api/login", { config: { isPublic: true } }, async (request, reply) => {
    const credentials = loginSchema.safeParse(request.body);

    if (!credentials.success) {
      return reply.code(400).send({ error: MESSAGES.missingCredentials });
    }

    const token = await authService.signIn(credentials.data);

    if (!token) {
      return reply.code(401).send({ error: MESSAGES.wrongCredentials });
    }

    reply.setCookie(SESSION_COOKIE, token, {
      ...cookieOptions,
      maxAge: SESSION_LIFETIME_SECONDS,
    });

    return { username };
  });

  app.post("/api/logout", async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE];

    if (token) {
      await authService.signOut(token);
    }

    return reply.clearCookie(SESSION_COOKIE, cookieOptions).code(204).send();
  });

  app.get("/api/session", async () => ({ username }));
}
