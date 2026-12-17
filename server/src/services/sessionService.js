import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Session } from "../models/Session.js";

export const SESSION_COOKIE = "anon_session";
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createGuestSession() {
  const token = randomBytes(32).toString("base64url");
  const sessionId = randomUUID();
  const session = await Session.create({
    _id: sessionId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS)
  });
  return { session, token };
}

export async function findSessionByToken(token) {
  if (!token || token.length > 128) return null;
  return Session.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() }
  });
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
    maxAge: SESSION_TTL_MS
  };
}
