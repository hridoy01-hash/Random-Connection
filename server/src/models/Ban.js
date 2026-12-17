import mongoose from "mongoose";

const banSchema = new mongoose.Schema({
  sessionReference: { type: String, required: true, index: true },
  reason: { type: String, required: true, maxlength: 500 },
  banType: { type: String, enum: ["temporary", "permanent"], required: true },
  status: { type: String, enum: ["active", "revoked", "expired"], default: "active", index: true },
  expiresAt: { type: Date, default: null, index: true },
  bannedBy: { type: String, required: true },
  revokedAt: { type: Date, default: null }
}, { timestamps: true, versionKey: false });

banSchema.index({ sessionReference: 1, status: 1 });
export const Ban = mongoose.model("Ban", banSchema);
