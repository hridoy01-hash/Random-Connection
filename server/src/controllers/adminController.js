import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { Admin } from "../models/Admin.js";
import { AuditLog } from "../models/AuditLog.js";
import { Ban } from "../models/Ban.js";
import { Report } from "../models/Report.js";
import { Room } from "../models/Room.js";
import { Session } from "../models/Session.js";
import { env } from "../config/env.js";
import { signAdminSession } from "../services/adminSession.js";
import { endActiveRoom } from "../services/matchingService.js";
import { cookiePolicy } from "../utils/cookiePolicy.js";

const adminCookiePolicy = cookiePolicy("strict");
const ADMIN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: adminCookiePolicy.secure,
  sameSite: adminCookiePolicy.sameSite,
  path: "/",
  maxAge: 12 * 60 * 60 * 1000
};

function setAdminSessionCookies(admin, res) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + ADMIN_COOKIE_OPTIONS.maxAge;
  const signature = signAdminSession(admin.id, token, expiresAt, env.SESSION_SECRET, admin.sessionVersion ?? 0);
  for (const [name, value] of [
    ["admin_id", admin.id],
    ["admin_session", `${expiresAt}.${token}`],
    ["admin_signature", signature]
  ]) {
    res.cookie(name, value, ADMIN_COOKIE_OPTIONS);
  }
}

export async function bootstrapAdmin() {
  if (await Admin.exists({})) return;

  const password = process.env.ADMIN_PASSWORD || randomBytes(18).toString("base64url");
  const email = env.ADMIN_EMAIL;
  const passwordHash = await bcrypt.hash(password, 12);
  await Admin.create({ email, passwordHash, role: "super-admin" });

  console.log(`Initial admin account created: ${email}`);
  if (!process.env.ADMIN_PASSWORD) {
    console.log(`One-time admin password: ${password}`);
    console.log("Save this password now. It will not be shown again.");
  }
}

export async function loginAdmin(req, res) {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email: email.toLowerCase(), status: "active" }).select("+passwordHash");
  if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
    return res.status(401).json({ success: false, error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect" } });
  }

  setAdminSessionCookies(admin, res);
  admin.lastLoginAt = new Date();
  await admin.save();
  await AuditLog.create({ adminId: admin.id, action: "admin.login" });

  return res.json({
    success: true,
    data: { admin: { id: admin.id, email: admin.email, role: admin.role } }
  });
}

export async function logoutAdmin(req, res) {
  for (const name of ["admin_id", "admin_session", "admin_signature"]) {
    res.clearCookie(name, { ...ADMIN_COOKIE_OPTIONS, maxAge: undefined });
  }
  res.json({ success: true, data: { loggedOut: true } });
}

export async function getAdmin(req, res) {
  res.json({ success: true, data: { admin: req.admin } });
}

export async function updateAdminProfile(req, res) {
  const { currentPassword, newEmail, newPassword } = req.body;
  const admin = await Admin.findById(req.admin.id).select("+passwordHash");
  if (!admin || !(await bcrypt.compare(currentPassword, admin.passwordHash))) {
    return res.status(401).json({
      success: false,
      error: { code: "CURRENT_PASSWORD_INVALID", message: "Current password is incorrect" }
    });
  }

  const normalizedEmail = newEmail?.trim().toLowerCase();
  if (normalizedEmail && normalizedEmail !== admin.email) {
    const existing = await Admin.exists({ email: normalizedEmail, _id: { $ne: admin.id } });
    if (existing) {
      return res.status(409).json({
        success: false,
        error: { code: "EMAIL_IN_USE", message: "That email address is already in use" }
      });
    }
    admin.email = normalizedEmail;
  }

  let passwordChanged = false;
  if (newPassword) {
    if (await bcrypt.compare(newPassword, admin.passwordHash)) {
      return res.status(400).json({
        success: false,
        error: { code: "PASSWORD_UNCHANGED", message: "Choose a password different from your current one" }
      });
    }
    admin.passwordHash = await bcrypt.hash(newPassword, 12);
    passwordChanged = true;
  }

  const emailChanged = normalizedEmail !== undefined && normalizedEmail !== req.admin.email;
  if (!emailChanged && !passwordChanged) {
    return res.status(400).json({
      success: false,
      error: { code: "NO_PROFILE_CHANGE", message: "Enter a new email address or password" }
    });
  }

  admin.sessionVersion = (admin.sessionVersion ?? 0) + 1;
  try {
    await admin.save();
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        error: { code: "EMAIL_IN_USE", message: "That email address is already in use" }
      });
    }
    throw error;
  }

  setAdminSessionCookies(admin, res);
  await AuditLog.create({
    adminId: admin.id,
    action: "admin.profile_updated",
    details: { emailChanged, passwordChanged }
  });
  return res.json({
    success: true,
    data: { admin: { id: admin.id, email: admin.email, role: admin.role } }
  });
}

export async function dashboard(req, res) {
  const onlineSince = new Date(Date.now() - 45_000);
  const [onlineUsers, waitingUsers, activeRooms, totalRooms, pendingReports, totalReports, bannedUsers, recentReports] =
    await Promise.all([
      Session.countDocuments({ expiresAt: { $gt: new Date() }, lastSeenAt: { $gt: onlineSince } }),
      Session.countDocuments({ status: "waiting", expiresAt: { $gt: new Date() }, lastSeenAt: { $gt: onlineSince } }),
      Room.countDocuments({ status: "active" }),
      Room.countDocuments(),
      Report.countDocuments({ status: "pending" }),
      Report.countDocuments(),
      Session.countDocuments({ status: "banned" }),
      Report.find().sort({ createdAt: -1 }).limit(8).select("-evidence").lean()
    ]);

  res.json({
    success: true,
    data: {
      metrics: { onlineUsers, waitingUsers, activeRooms, totalRooms, pendingReports, totalReports, bannedUsers },
      recentReports
    }
  });
}

export async function listReports(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const status = ["pending", "reviewed", "dismissed"].includes(req.query.status) ? req.query.status : undefined;
  const filter = status ? { status } : {};
  const [reports, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Report.countDocuments(filter)
  ]);
  res.json({ success: true, data: { reports, page, limit, total } });
}

export async function reviewReport(req, res) {
  const { status, moderatorNote = "" } = req.body;
  const report = await Report.findByIdAndUpdate(
    req.params.reportId,
    { $set: { status, moderatorNote, reviewedAt: new Date() } },
    { new: true, runValidators: true }
  );
  if (!report) return res.status(404).json({ success: false, error: { code: "REPORT_NOT_FOUND", message: "Report not found" } });
  await AuditLog.create({
    adminId: req.admin.id,
    action: `report.${req.body.status}`,
    targetId: report.id,
    details: { reason: report.reason, moderatorNote: req.body.moderatorNote }
  });
  return res.json({ success: true, data: { report } });
}

export async function activeRooms(req, res) {
  const rooms = await Room.find({ status: "active" }).sort({ startedAt: -1 }).limit(100).lean();
  res.json({ success: true, data: { rooms } });
}

export async function listAuditLogs(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
  const [logs, total] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    AuditLog.countDocuments()
  ]);
  res.json({ success: true, data: { logs, total, page, limit } });
}

export async function createBan(req, res) {
  const { sessionReference, reason, banType, expiresAt } = req.body;
  const target = await Session.findById(sessionReference).select("currentRoomId");
  if (!target) {
    return res.status(404).json({ success: false, error: { code: "SESSION_NOT_FOUND", message: "Session reference was not found" } });
  }
  if (target.currentRoomId) {
    const io = req.app.get("io");
    if (io) {
      await endActiveRoom(target.currentRoomId, io, sessionReference, "moderated");
    }
  }
  const ban = await Ban.create({
    sessionReference,
    reason,
    banType,
    expiresAt: banType === "temporary" ? expiresAt : null,
    bannedBy: req.admin.id
  });
  await Session.updateOne({ _id: sessionReference }, { $set: { status: "banned", currentRoomId: null } });
  await AuditLog.create({
    adminId: req.admin.id,
    action: "session.banned",
    targetId: sessionReference,
    details: { banId: ban.id, banType, reason }
  });
  return res.status(201).json({ success: true, data: { ban } });
}

export async function revokeBan(req, res) {
  const ban = await Ban.findOneAndUpdate(
    { _id: req.params.banId, status: "active" },
    { $set: { status: "revoked", revokedAt: new Date() } },
    { new: true }
  );
  if (!ban) {
    return res.status(404).json({ success: false, error: { code: "BAN_NOT_FOUND", message: "Active ban not found" } });
  }
  const otherActiveBan = await Ban.exists({
    _id: { $ne: ban.id },
    sessionReference: ban.sessionReference,
    status: "active",
    $or: [{ banType: "permanent" }, { expiresAt: { $gt: new Date() } }]
  });
  if (!otherActiveBan) {
    await Session.updateOne({ _id: ban.sessionReference, status: "banned" }, { $set: { status: "available" } });
  }
  await AuditLog.create({
    adminId: req.admin.id,
    action: "session.ban_revoked",
    targetId: ban.sessionReference,
    details: { banId: ban.id }
  });
  return res.json({ success: true, data: { ban } });
}

