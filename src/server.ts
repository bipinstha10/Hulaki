import path from "node:path";
import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";
import { HOST } from "./constants/http.js";
import { createDatabase, createPool } from "./db/client.js";
import { runMigrations } from "./db/migrate.js";
import { BufferPublisher } from "./repositories/buffer-publisher.js";
import { DiskMediaStorage } from "./repositories/disk-media-storage.js";
import { PostgresSessionRepository } from "./repositories/postgres-session-repository.js";
import { PostgresVideoRepository } from "./repositories/postgres-video-repository.js";
import { AuthService } from "./services/auth-service.js";
import { PublishService } from "./services/publish-service.js";
import { VideoService } from "./services/video-service.js";

const config = loadConfig();
const pool = createPool(config.databaseUrl);
const database = createDatabase(pool);
const owner = { username: config.username, password: config.password };
const storage = new DiskMediaStorage(config.mediaDir);
const videos = new PostgresVideoRepository(database);
const publishService = new PublishService(
  new BufferPublisher({ apiKey: config.bufferApiKey, organizationId: config.bufferOrgId }),
  storage,
  videos,
);
const app = await buildApp({
  authService: new AuthService(owner, new PostgresSessionRepository(database)),
  videoService: new VideoService(storage, videos),
  publishService,
  mediaDir: path.resolve(config.mediaDir),
  username: config.username,
  secureCookie: config.isProduction,
});

pool.on("error", (error) => app.log.error(error));

try {
  await runMigrations(database);

  const interrupted = await publishService.recoverInterruptedPosts();

  if (interrupted > 0) {
    app.log.warn(`${interrupted} posts were interrupted while sending`);
  }

  await app.listen({ host: HOST, port: config.port });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
