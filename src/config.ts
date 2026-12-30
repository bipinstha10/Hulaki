import { z } from "zod";
import { MIN_PASSWORD_LENGTH } from "./constants/auth.js";
import { DEFAULT_PORT } from "./constants/http.js";

const schema = z.object({
  NODE_ENV: z.string().optional(),
  APP_USERNAME: z.string().min(1),
  APP_PASSWORD: z.string().min(MIN_PASSWORD_LENGTH),
  PORT: z.coerce.number().int().min(1).max(65535).default(DEFAULT_PORT),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  MEDIA_DIR: z.string().min(1),
  BUFFER_API_KEY: z.string().min(1),
  BUFFER_ORG_ID: z.string().min(1),
});

export function loadConfig() {
  const result = schema.safeParse(process.env);

  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `- ${issue.path.join(".")}: ${issue.message}`,
    );

    throw new Error(`Check these settings in .env:\n${problems.join("\n")}`);
  }

  return {
    username: result.data.APP_USERNAME,
    password: result.data.APP_PASSWORD,
    port: result.data.PORT,
    databaseUrl: result.data.DATABASE_URL,
    mediaDir: result.data.MEDIA_DIR,
    bufferApiKey: result.data.BUFFER_API_KEY,
    bufferOrgId: result.data.BUFFER_ORG_ID,
    isProduction: result.data.NODE_ENV === "production",
  };
}
