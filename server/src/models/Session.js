import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema({
  _id: { type: String },
  tokenHash: { type: String, required: true, unique: true, select: false },
  status: {
    type: String,
    enum: ["available", "waiting", "active", "banned"],
    default: "available",
    index: true
  },
  currentRoomId: { type: String, default: null, index: true },
  blockedSessionIds: { type: [String], default: [] },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  lastSeenAt: { type: Date, default: Date.now }
}, { timestamps: true, versionKey: false });

export const Session = mongoose.model("Session", sessionSchema);
