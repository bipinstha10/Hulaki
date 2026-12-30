import { and, eq, gt } from "drizzle-orm";
import type { Database } from "../db/client.js";
import { sessions } from "../db/schema.js";
import type { SessionRepository } from "../interfaces/session-repository.js";
import type { Session } from "../models/session.js";

export class PostgresSessionRepository implements SessionRepository {
  constructor(private readonly database: Database) {}

  async create(session: Session): Promise<void> {
    await this.database.insert(sessions).values(session);
  }

  async isActive(tokenHash: string, now: Date): Promise<boolean> {
    const rows = await this.database
      .select()
      .from(sessions)
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)));

    return rows.length > 0;
  }

  async delete(tokenHash: string): Promise<void> {
    await this.database.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }
}
