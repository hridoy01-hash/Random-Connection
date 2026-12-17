import { z } from "zod";
import { createGuestSession, findSessionByToken, SESSION_COOKIE, sessionCookieOptions } from "../services/sessionService.js";
import { endActiveRoom } from "../services/matchingService.js";

export async function createSession(req, res) {
  const consent = z.object({ adultConfirmed: z.literal(true) }).safeParse(req.body);
  if (!consent.success) {
    return res.status(400).json({
      success: false,
      error: { code: "AGE_CONFIRMATION_REQUIRED", message: "Confirm that you are 18 or older to start a guest session" }
    });
  }
  const { session, token } = await createGuestSession();
  res.cookie(SESSION_COOKIE, token, sessionCookieOptions());
  res.status(201).json({
    success: true,
    data: { sessionId: session.id, expiresAt: session.expiresAt }
  });
}

export async function getSession(req, res) {
  res.json({
    success: true,
    data: { sessionId: req.guestSession.id, expiresAt: req.guestSession.expiresAt }
  });
}

export async function deleteSession(req, res) {
  const token = req.cookies[SESSION_COOKIE];
  const session = await findSessionByToken(token);
  if (session) {
    if (session.currentRoomId && req.app.get("io")) {
      await endActiveRoom(session.currentRoomId, req.app.get("io"), session.id, "session-ended");
      req.app.get("io").in(`session:${session.id}`).disconnectSockets(true);
    }
    session.status = "available";
    session.currentRoomId = null;
    session.expiresAt = new Date();
    await session.save();
  }
  const clearOptions = sessionCookieOptions();
  delete clearOptions.maxAge;
  res.clearCookie(SESSION_COOKIE, clearOptions);
  res.json({ success: true, data: { ended: true } });
}
