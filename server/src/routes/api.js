import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { Admin } from "../models/Admin.js";
import { Ban } from "../models/Ban.js";
import { Report } from "../models/Report.js";
import { Room } from "../models/Room.js";
import { Session } from "../models/Session.js";
import { createSession, deleteSession, getSession } from "../controllers/sessionController.js";
import {
  activeRooms,
  createBan,
  dashboard,
  getAdmin,
  listReports,
  loginAdmin,
  listAuditLogs,
  logoutAdmin,
  requestAdminPasswordReset,
  resetAdminPassword,
  revokeBan,
  reviewReport,
  updateAdminProfile
} from "../controllers/adminController.js";
import { requireAdmin } from "../middlewares/requireAdmin.js";
import { requireRole } from "../middlewares/requireRole.js";
import { requireSameOrigin } from "../middlewares/requireSameOrigin.js";
import { requireSession } from "../middlewares/requireSession.js";
import { forgotPasswordSchema, resetPasswordSchema } from "../validators/adminPasswordReset.js";

const router = Router();
const loginRateLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false
});
const passwordResetRateLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false
});
const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(200)
});
const reportReviewSchema = z.object({
  status: z.enum(["reviewed", "dismissed"]),
  moderatorNote: z.string().trim().max(500).default("")
});
const adminProfileSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newEmail: z.string().trim().email().max(254).optional(),
  newPassword: z.string().min(12).max(200).optional()
}).strict().refine((value) => value.newEmail !== undefined || value.newPassword !== undefined, {
  message: "Provide a new email address or password"
});
const banSchema = z.object({
  sessionReference: z.string().uuid(),
  reason: z.string().trim().min(3).max(500),
  banType: z.enum(["temporary", "permanent"]),
  expiresAt: z.coerce.date().optional()
}).strict().refine((value) => value.banType === "temporary" ? value.expiresAt > new Date() : !value.expiresAt, {
  message: "Temporary bans need a future expiry; permanent bans must not include one"
});

router.post("/sessions/guest", rateLimit({
  windowMs: 60 * 60_000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false
}), createSession);
router.get("/sessions/me", requireSession, getSession);
router.delete("/sessions/me", deleteSession);

router.get("/matching/status", requireSession, async (req, res) => {
  let session = req.guestSession;
  const room = session.currentRoomId
    ? await Room.findOne({ roomId: session.currentRoomId, status: "active" }).select("roomId startedAt")
    : null;
  if (session.status === "active" && !room) {
    await Session.updateOne({ _id: session.id, status: "active" }, { $set: { status: "available", currentRoomId: null } });
    session = { ...session.toObject(), status: "available" };
  }
  res.json({
    success: true,
    data: { status: room ? "active" : session.status, room }
  });
});

router.get("/blocks", requireSession, (req, res) => {
  res.json({ success: true, data: { blockedSessionIds: req.guestSession.blockedSessionIds } });
});

router.post("/blocks", requireSession, async (req, res) => {
  const body = z.object({ sessionId: z.string().uuid() }).safeParse(req.body);
  if (!body.success || body.data.sessionId === req.guestSession.id) {
    return res.status(400).json({ success: false, error: { code: "INVALID_BLOCK", message: "Provide a valid stranger session ID" } });
  }
  await Session.updateOne({ _id: req.guestSession.id }, { $addToSet: { blockedSessionIds: body.data.sessionId } });
  return res.status(201).json({ success: true, data: { blocked: true } });
});

router.delete("/blocks/:sessionId", requireSession, async (req, res) => {
  const id = z.string().uuid().safeParse(req.params.sessionId);
  if (!id.success) {
    return res.status(400).json({ success: false, error: { code: "INVALID_BLOCK", message: "Invalid session reference" } });
  }
  await Session.updateOne({ _id: req.guestSession.id }, { $pull: { blockedSessionIds: id.data } });
  return res.json({ success: true, data: { unblocked: true } });
});

router.post("/admin/auth/login", requireSameOrigin, loginRateLimit, async (req, res, next) => {
  const input = loginSchema.safeParse(req.body);
  if (!input.success) {
    return res.status(400).json({ success: false, error: { code: "INVALID_REQUEST", message: "Enter a valid email and password" } });
  }

  req.body = input.data;
  try {
    await loginAdmin(req, res);
  } catch (error) {
    next(error);
  }
});

router.post("/admin/auth/forgot-password", requireSameOrigin, passwordResetRateLimit, async (req, res, next) => {
  const input = forgotPasswordSchema.safeParse(req.body);
  if (!input.success) {
    return res.status(400).json({
      success: false,
      error: { code: "INVALID_EMAIL", message: "Enter a valid email address." }
    });
  }
  req.body = { email: input.data.email.toLowerCase() };
  try {
    await requestAdminPasswordReset(req, res);
  } catch (error) {
    next(error);
  }
});

router.post("/admin/auth/reset-password", requireSameOrigin, passwordResetRateLimit, async (req, res, next) => {
  const input = resetPasswordSchema.safeParse(req.body);
  if (!input.success) {
    return res.status(400).json({
      success: false,
      error: { code: "INVALID_RESET", message: "Provide a valid reset link and a password of at least 12 characters." }
    });
  }
  req.body = input.data;
  try {
    await resetAdminPassword(req, res);
  } catch (error) {
    next(error);
  }
});

router.post("/admin/auth/logout", requireSameOrigin, logoutAdmin);
router.get("/admin/auth/me", requireAdmin, getAdmin);
router.patch("/admin/auth/profile", requireAdmin, requireSameOrigin, async (req, res, next) => {
  const body = adminProfileSchema.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({
      success: false,
      error: { code: "INVALID_PROFILE_UPDATE", message: "Enter your current password and a valid new email or password" }
    });
  }
  req.body = body.data;
  try {
    await updateAdminProfile(req, res);
  } catch (error) {
    next(error);
  }
});
router.get("/admin/dashboard", requireAdmin, dashboard);
router.get("/admin/rooms/active", requireAdmin, activeRooms);
router.get("/admin/reports", requireAdmin, listReports);
router.patch("/admin/reports/:reportId", requireAdmin, requireRole("super-admin", "admin", "moderator"), requireSameOrigin, async (req, res, next) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.reportId)) {
    return res.status(400).json({ success: false, error: { code: "INVALID_REPORT_ID", message: "Invalid report identifier" } });
  }
  const body = reportReviewSchema.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ success: false, error: { code: "INVALID_REQUEST", message: "Provide a valid review status and note" } });
  }
  req.body = body.data;
  try {
    await reviewReport(req, res);
  } catch (error) {
    next(error);
  }
});

router.get("/admin/users", requireAdmin, async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const filter = req.query.status && ["available", "waiting", "active", "banned"].includes(req.query.status)
    ? { status: req.query.status }
    : {};
  const [users, total] = await Promise.all([
    Session.find(filter).sort({ lastSeenAt: -1 }).skip((page - 1) * limit).limit(limit)
      .select("_id status currentRoomId createdAt lastSeenAt expiresAt").lean(),
    Session.countDocuments(filter)
  ]);
  res.json({ success: true, data: { users, total, page, limit } });
});

router.get("/admin/analytics", requireAdmin, async (req, res) => {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [sessionsCreated, roomsStarted, reportsCreated] = await Promise.all([
    Session.countDocuments({ createdAt: { $gte: since } }),
    Room.countDocuments({ startedAt: { $gte: since } }),
    Report.countDocuments({ createdAt: { $gte: since } })
  ]);
  res.json({ success: true, data: { last7Days: { sessionsCreated, roomsStarted, reportsCreated } } });
});

router.get("/admin/audit-logs", requireAdmin, listAuditLogs);

router.get("/admin/bans", requireAdmin, requireRole("super-admin", "admin"), async (req, res) => {
  const bans = await Ban.find({ status: "active" }).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ success: true, data: { bans } });
});
router.post("/admin/bans", requireAdmin, requireRole("super-admin", "admin"), requireSameOrigin, async (req, res, next) => {
  const body = banSchema.safeParse(req.body);
  if (!body.success) {
    return res.status(400).json({ success: false, error: { code: "INVALID_REQUEST", message: "Provide a valid ban reason, type, and expiry" } });
  }
  req.body = body.data;
  try {
    await createBan(req, res);
  } catch (error) {
    next(error);
  }
});
router.delete("/admin/bans/:banId", requireAdmin, requireRole("super-admin", "admin"), requireSameOrigin, (req, res, next) => {
  if (!/^[a-f\d]{24}$/i.test(req.params.banId)) {
    return res.status(400).json({ success: false, error: { code: "INVALID_BAN_ID", message: "Invalid ban identifier" } });
  }
  return revokeBan(req, res, next);
});

router.get("/admin/health", requireAdmin, async (req, res) => {
  const [db, pending] = await Promise.all([
    Admin.db.db.admin().ping(),
    Report.countDocuments({ status: "pending" })
  ]);
  res.json({ success: true, data: { database: db.ok === 1 ? "up" : "down", pendingReports: pending } });
});

export default router;
