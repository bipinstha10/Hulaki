import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { SESSION_LIFETIME_SECONDS, SESSION_TOKEN_BYTES } from "../constants/auth.js";
import type { SessionRepository } from "../interfaces/session-repository.js";

export interface Credentials {
  username: string;
  password: string;
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest();
}

function hashToken(token: string) {
  return sha256(token).toString("hex");
}

function isSame(left: string, right: string) {
  return timingSafeEqual(sha256(left), sha256(right));
}

export class AuthService {
  constructor(
    private readonly owner: Credentials,
    private readonly sessions: SessionRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async signIn(attempt: Credentials): Promise<string | null> {
    const usernameMatches = isSame(attempt.username, this.owner.username);
    const passwordMatches = isSame(attempt.password, this.owner.password);

    if (!usernameMatches || !passwordMatches) {
      return null;
    }

    const token = randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
    const createdAt = this.now();
    const expiresAt = new Date(createdAt.getTime() + SESSION_LIFETIME_SECONDS * 1000);

    await this.sessions.create({ tokenHash: hashToken(token), createdAt, expiresAt });

    return token;
  }

  async isSignedIn(token: string | undefined): Promise<boolean> {
    if (!token) {
      return false;
    }

    return this.sessions.isActive(hashToken(token), this.now());
  }

  async signOut(token: string): Promise<void> {
    await this.sessions.delete(hashToken(token));
  }
}
