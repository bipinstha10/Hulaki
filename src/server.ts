import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";
import { HOST } from "./constants/http.js";
import { createDatabase, createPool } from "./db/client.js";
import { runMigrations } from "./db/migrate.js";

const config = loadConfig();
const app = buildApp();
const pool = createPool(config.databaseUrl);
const database = createDatabase(pool);

pool.on("error", (error) => app.log.error(error));

try {
  await runMigrations(database);
  await app.listen({ host: HOST, port: config.port });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
