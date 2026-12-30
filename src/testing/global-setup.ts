import { runMigrations } from "../db/migrate.js";
import { connectToTestDatabase } from "./database.js";

export default async function setup() {
  const { pool, database } = connectToTestDatabase();

  await runMigrations(database);
  await pool.end();
}
