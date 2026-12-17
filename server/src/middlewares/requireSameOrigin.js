import { env } from "../config/env.js";

export function requireSameOrigin(req, res, next) {
  const origin = req.get("origin");
  if (origin && origin !== env.CLIENT_URL) {
    return res.status(403).json({
      success: false,
      error: { code: "ORIGIN_REJECTED", message: "Request origin is not allowed" }
    });
  }
  return next();
}
