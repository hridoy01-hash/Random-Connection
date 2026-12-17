import mongoose from "mongoose";

const reportSchema = new mongoose.Schema({
  reporterSessionReference: { type: String, required: true, index: true },
  reportedSessionReference: { type: String, required: true, index: true },
  roomId: { type: String, required: true, index: true },
  reason: {
    type: String,
    enum: ["harassment", "abusive-language", "spam", "sexual-content", "scam", "threats", "other"],
    required: true
  },
  description: { type: String, maxlength: 500, default: "" },
  evidence: [{
    content: { type: String, maxlength: 1000 },
    sentAt: Date
  }],
  status: { type: String, enum: ["pending", "reviewed", "dismissed"], default: "pending", index: true },
  reviewedBy: { type: String, default: null },
  moderatorNote: { type: String, maxlength: 500, default: "" },
  reviewedAt: { type: Date, default: null },
  expiresAt: { type: Date, default: () => new Date(Date.now() + 180 * 24 * 60 * 60 * 1000), index: { expires: 0 } }
}, { timestamps: true, versionKey: false });

export const Report = mongoose.model("Report", reportSchema);
