import { Admin } from "../models/Admin.js";
import { env } from "../config/env.js";
import { signAdminSession, verifyAdminSignature } from "../services/adminSession.js";

export async function requireAdmin(req, res, next) {
  const token = req.cookies.admin_session;
  const adminId = req.cookies.admin_id;
  const signature = req.cookies.admin_signature;
  if (!token || !adminId || !signature) {
    return res.status(401).json({ success: false, error: { code: "ADMIN_AUTH_REQUIRED", message: "Admin login required" } });
  }

  const [expiresAtText, nonce] = token.split(".");
  const expiresAt = Number(expiresAtText);
  if (!nonce || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    return res.status(401).json({ success: false, error: { code: "ADMIN_AUTH_INVALID", message: "Admin session has expired" } });
  }
  try {
    const admin = await Admin.findOne({ _id: adminId, status: "active" }).select("_id email role sessionVersion");
    if (!admin) {
      return res.status(401).json({ success: false, error: { code: "ADMIN_AUTH_INVALID", message: "Admin session is invalid" } });
    }
    const expected = signAdminSession(adminId, nonce, expiresAt, env.SESSION_SECRET, admin.sessionVersion);
    if (!verifyAdminSignature(expected, signature)) {
      return res.status(401).json({ success: false, error: { code: "ADMIN_AUTH_INVALID", message: "Admin session is invalid" } });
    }
    req.admin = admin;
    return next();
  } catch (error) {
    return next(error);
  }
}
