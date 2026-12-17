import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { Room } from "../models/Room.js";
import { Session } from "../models/Session.js";

const PRESENCE_WINDOW_MS = 45_000;

export async function matchOrQueue(sessionId) {
  const active = await Session.findById(sessionId).select("status currentRoomId");
  if (!active) throw new Error("Guest session has expired");
  if (active.status === "active" && active.currentRoomId) {
    return { status: "active", roomId: active.currentRoomId };
  }
  if (active.status === "waiting") return { status: "waiting" };
  if (active.status === "banned") throw new Error("This session is not eligible to chat");

  const outcome = await mongoose.connection.transaction(async (transaction) => {
    const user = await Session.findOne({
      _id: sessionId,
      status: { $in: ["available", "waiting"] },
      expiresAt: { $gt: new Date() }
    }).session(transaction);

    if (!user) {
      const current = await Session.findById(sessionId).session(transaction).select("status currentRoomId");
      if (current?.status === "active" && current.currentRoomId) {
        return { status: "active", roomId: current.currentRoomId };
      }
      if (current?.status === "waiting") return { status: "waiting" };
      throw new Error("Guest session is not available");
    }

    const candidateQuery = {
      _id: { $ne: sessionId, $nin: user.blockedSessionIds },
      status: "waiting",
      currentRoomId: null,
      expiresAt: { $gt: new Date() },
      lastSeenAt: { $gt: new Date(Date.now() - PRESENCE_WINDOW_MS) },
      blockedSessionIds: { $nin: [sessionId] }
    };
    const candidate = await Session.findOne(candidateQuery)
      .sort({ updatedAt: 1 })
      .session(transaction);

    if (!candidate) {
      await Session.updateOne(
        { _id: sessionId, status: { $in: ["available", "waiting"] } },
        { $set: { status: "waiting", lastSeenAt: new Date() } },
        { session: transaction }
      );
      return { status: "waiting" };
    }

    const roomId = randomUUID();
    const claimedCandidate = await Session.findOneAndUpdate(
      { _id: candidate._id, status: "waiting", currentRoomId: null },
      { $set: { status: "active", currentRoomId: roomId } },
      { new: true, session: transaction }
    );

    if (!claimedCandidate) {
      throw new Error("Match reservation changed; please retry");
    }

    await Session.updateOne(
      { _id: sessionId, status: { $in: ["available", "waiting"] } },
      { $set: { status: "active", currentRoomId: roomId, lastSeenAt: new Date() } },
      { session: transaction }
    );
    await Room.create([{
      roomId,
      participants: [sessionId, claimedCandidate._id],
      status: "active",
      startedAt: new Date()
    }], { session: transaction });

    return {
      status: "matched",
      roomId,
      partnerSessionId: claimedCandidate._id
    };
  });

  return outcome;
}

export async function endActiveRoom(roomId, io, departingSessionId = null, reason = "left") {
  const room = await mongoose.connection.transaction(async (transaction) => {
    const active = await Room.findOne({ roomId, status: "active" }).session(transaction);
    if (!active) return null;
    const endedAt = new Date();
    const endedRoom = await Room.findOneAndUpdate(
      { roomId, status: "active" },
      {
        $set: {
          status: "ended",
          endedAt,
          durationSeconds: Math.max(0, Math.floor((endedAt.getTime() - active.startedAt.getTime()) / 1000))
        }
      },
      { new: true, session: transaction }
    );
    if (!endedRoom) return null;
    await Session.updateMany(
      { _id: { $in: endedRoom.participants }, currentRoomId: roomId },
      { $set: { currentRoomId: null, status: "available" } },
      { session: transaction }
    );
    return endedRoom;
  });
  if (!room) return null;

  for (const participantId of room.participants) {
    io.to(`session:${participantId}`).emit("room:ended", {
      roomId,
      reason,
      youLeft: participantId === departingSessionId
    });
  }
  return room;
}
