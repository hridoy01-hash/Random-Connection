import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema({
  adminId: { type: String, required: true, index: true },
  action: { type: String, required: true, index: true },
  targetId: { type: String, default: null, index: true },
  details: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: { createdAt: true, updatedAt: false }, versionKey: false });

auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 180 * 24 * 60 * 60 });
export const AuditLog = mongoose.model("AuditLog", auditLogSchema);
