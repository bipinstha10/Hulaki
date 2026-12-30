import type { Session } from "../models/session.js";

export interface SessionRepository {
  create(session: Session): Promise<void>;
  isActive(tokenHash: string, now: Date): Promise<boolean>;
  delete(tokenHash: string): Promise<void>;
}
