import { createDatabase, createPool } from "../db/client.js";

const TEST_DATABASE_URL = "postgres://hulaki:hulaki-test@127.0.0.1:5433/hulaki";

export function connectToTestDatabase() {
  const pool = createPool(TEST_DATABASE_URL);

  return { pool, database: createDatabase(pool) };
}
