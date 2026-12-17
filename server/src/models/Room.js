import mongoose from "mongoose";

const roomSchema = new mongoose.Schema({
  roomId: { type: String, required: true, unique: true },
  participants: { type: [String], required: true, index: true },
  status: { type: String, enum: ["active", "ended"], default: "active", index: true },
  startedAt: { type: Date, required: true },
  endedAt: { type: Date, default: null },
  durationSeconds: { type: Number, default: null }
}, { timestamps: true, versionKey: false });

export const Room = mongoose.model("Room", roomSchema);
