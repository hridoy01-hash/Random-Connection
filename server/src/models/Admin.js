import mongoose from "mongoose";

const adminSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  passwordResetTokenHash: { type: String, default: null, select: false, index: true },
  passwordResetExpiresAt: { type: Date, default: null, select: false },
  role: { type: String, enum: ["super-admin", "admin", "moderator"], default: "super-admin" },
  status: { type: String, enum: ["active", "disabled"], default: "active" },
  sessionVersion: { type: Number, default: 0 },
  lastLoginAt: { type: Date, default: null }
}, { timestamps: true, versionKey: false });

export const Admin = mongoose.model("Admin", adminSchema);
