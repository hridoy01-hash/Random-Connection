import { findSessionByToken, SESSION_COOKIE } from "../services/sessionService.js";

export async function requireSession(req, res, next) {
  try {
    const session = await findSessionByToken(req.cookies[SESSION_COOKIE]);
    if (!session) {
      return res.status(401).json({
        success: false,
        error: { code: "SESSION_REQUIRED", message: "Create or restore a guest session" }
      });
    }

    req.guestSession = session;
    await session.updateOne({ $set: { lastSeenAt: new Date() } });
    return next();
  } catch (error) {
    return next(error);
  }
}
