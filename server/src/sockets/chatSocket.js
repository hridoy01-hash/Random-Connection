import { randomUUID } from "node:crypto";
import { Session } from "../models/Session.js";
import { Room } from "../models/Room.js";
import { Report } from "../models/Report.js";
import { endActiveRoom, matchOrQueue } from "../services/matchingService.js";
import { findSessionByToken, SESSION_COOKIE } from "../services/sessionService.js";
import { messageSchema, reportSchema, roomActionSchema } from "../validators/chat.js";

const messagesByRoom = new Map();
const recentMessageIds = new Map();
const connectionsBySession = new Map();
const recentSendsBySession = new Map();
const recentReportsBySession = new Map();

function readCookie(header, name) {
  const item = header?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return item ? decodeURIComponent(item.slice(name.length + 1)) : null;
}

function sendError(socket, code, message) {
  socket.emit("error:occurred", { code, message });
}

export function attachChatSockets(io) {
  io.use(async (socket, next) => {
    try {
      const token = readCookie(socket.handshake.headers.cookie, SESSION_COOKIE);
      const session = await findSessionByToken(token);
      if (!session || session.status === "banned") return next(new Error("A valid guest session is required"));
      socket.data.sessionId = session.id;
      return next();
    } catch (error) {
      return next(error);
    }
  });

  io.on("connection", async (socket) => {
    const sessionId = socket.data.sessionId;
    const sessionRoom = `session:${sessionId}`;
    const connections = connectionsBySession.get(sessionId) ?? new Set();
    connections.add(socket.id);
    connectionsBySession.set(sessionId, connections);
    socket.join(sessionRoom);
    await Session.updateOne({ _id: sessionId }, { $set: { lastSeenAt: new Date() } });
    socket.emit("session:ready", { sessionId });

    const heartbeat = setInterval(() => {
      Session.updateOne({ _id: sessionId }, { $set: { lastSeenAt: new Date() } }).catch((error) => {
        console.error("Could not update guest presence:", error.message);
      });
    }, 20_000);
    heartbeat.unref();

    socket.on("matching:start", async (_payload, acknowledge) => {
      try {
        const result = await matchOrQueue(sessionId);
        if (result.status === "waiting") {
          socket.emit("matching:waiting", {});
        } else if (result.status === "matched") {
          io.to(`session:${result.partnerSessionId}`).socketsJoin(result.roomId);
          io.to(sessionRoom).socketsJoin(result.roomId);
          io.to(sessionRoom).emit("matching:found", { roomId: result.roomId });
          io.to(`session:${result.partnerSessionId}`).emit("matching:found", { roomId: result.roomId });
        } else if (result.status === "active") {
          socket.join(result.roomId);
          socket.emit("matching:found", { roomId: result.roomId });
        }
        acknowledge?.({ success: true, data: result });
      } catch (error) {
        acknowledge?.({ success: false, error: { message: error.message } });
        sendError(socket, "MATCHING_FAILED", error.message);
      }
    });

    socket.on("matching:cancel", async (_payload, acknowledge) => {
      try {
        await Session.updateOne(
          { _id: sessionId, status: "waiting" },
          { $set: { status: "available", lastSeenAt: new Date() } }
        );
        socket.emit("matching:cancelled", {});
        acknowledge?.({ success: true });
      } catch (error) {
        acknowledge?.({ success: false, error: { message: error.message } });
      }
    });

    socket.on("chat:send", async (payload, acknowledge) => {
      const parsed = messageSchema.safeParse(payload);
      if (!parsed.success) {
        acknowledge?.({ success: false, error: { message: "Message must be 1–1000 characters" } });
        return;
      }
      try {
        const sender = await Session.findById(sessionId).select("currentRoomId");
        const roomId = sender?.currentRoomId;
        if (!roomId) throw new Error("You are not in an active chat");
        const room = await Room.findOne({ roomId, status: "active", participants: sessionId }).select("participants");
        if (!room) throw new Error("Chat room is no longer active");

        const now = Date.now();
        const recentSends = (recentSendsBySession.get(sessionId) ?? []).filter((sentAt) => now - sentAt < 5_000);
        if (recentSends.length >= 8) throw new Error("You’re sending messages too quickly. Please wait a moment.");
        recentSends.push(now);
        recentSendsBySession.set(sessionId, recentSends);

        const dedupe = recentMessageIds.get(sessionId) ?? new Set();
        if (dedupe.has(parsed.data.clientMessageId)) {
          acknowledge?.({ success: true, duplicate: true });
          return;
        }
        dedupe.add(parsed.data.clientMessageId);
        if (dedupe.size > 200) dedupe.delete(dedupe.values().next().value);
        recentMessageIds.set(sessionId, dedupe);

        const message = {
          id: randomUUID(),
          clientMessageId: parsed.data.clientMessageId,
          content: parsed.data.content,
          sentAt: new Date().toISOString()
        };
        const recent = messagesByRoom.get(roomId) ?? [];
        recent.push({ ...message, senderSessionId: sessionId });
        if (recent.length > 30) recent.shift();
        messagesByRoom.set(roomId, recent);

        for (const participantId of room.participants) {
          io.to(`session:${participantId}`).emit("chat:message", {
            ...message,
            isOwn: participantId === sessionId
          });
        }
        acknowledge?.({ success: true, data: { id: message.id } });
      } catch (error) {
        acknowledge?.({ success: false, error: { message: error.message } });
      }
    });

    socket.on("chat:typing", async (payload) => {
      const parsed = roomActionSchema.safeParse(payload);
      if (!parsed.success) return;
      const room = await Room.findOne({
        roomId: parsed.data.roomId,
        status: "active",
        participants: sessionId
      }).select("participants");
      if (!room) return;
      for (const participantId of room.participants) {
        if (participantId !== sessionId) {
          io.to(`session:${participantId}`).emit("chat:typing", { isTyping: true });
        }
      }
    });

    socket.on("chat:stop_typing", async (payload) => {
      const parsed = roomActionSchema.safeParse(payload);
      if (!parsed.success) return;
      const room = await Room.findOne({
        roomId: parsed.data.roomId,
        status: "active",
        participants: sessionId
      }).select("participants");
      if (!room) return;
      for (const participantId of room.participants) {
        if (participantId !== sessionId) {
          io.to(`session:${participantId}`).emit("chat:typing", { isTyping: false });
        }
      }
    });

    socket.on("room:leave", async (payload, acknowledge) => {
      const parsed = roomActionSchema.safeParse(payload);
      if (!parsed.success) {
        acknowledge?.({ success: false, error: { message: "Invalid room" } });
        return;
      }
      const session = await Session.findById(sessionId).select("currentRoomId");
      if (session?.currentRoomId !== parsed.data.roomId) {
        acknowledge?.({ success: false, error: { message: "You are not a participant in this room" } });
        return;
      }
      await endActiveRoom(parsed.data.roomId, io, sessionId);
      messagesByRoom.delete(parsed.data.roomId);
      acknowledge?.({ success: true });
    });

    socket.on("user:next", async (_payload, acknowledge) => {
      try {
        const session = await Session.findById(sessionId).select("currentRoomId");
        if (session?.currentRoomId) {
          const previousRoomId = session.currentRoomId;
          await endActiveRoom(previousRoomId, io, sessionId, "next");
          messagesByRoom.delete(previousRoomId);
        }
        const result = await matchOrQueue(sessionId);
        if (result.status === "matched") {
          io.to(`session:${result.partnerSessionId}`).socketsJoin(result.roomId);
          io.to(sessionRoom).socketsJoin(result.roomId);
          io.to(sessionRoom).emit("matching:found", { roomId: result.roomId });
          io.to(`session:${result.partnerSessionId}`).emit("matching:found", { roomId: result.roomId });
        } else {
          socket.emit("matching:waiting", {});
        }
        acknowledge?.({ success: true, data: result });
      } catch (error) {
        acknowledge?.({ success: false, error: { message: error.message } });
      }
    });

    socket.on("user:block", async (payload, acknowledge) => {
      const parsed = roomActionSchema.safeParse(payload);
      if (!parsed.success) {
        acknowledge?.({ success: false, error: { message: "Invalid room" } });
        return;
      }
      const room = await Room.findOne({
        roomId: parsed.data.roomId,
        status: "active",
        participants: sessionId
      }).select("participants");
      if (!room) {
        acknowledge?.({ success: false, error: { message: "Chat room is no longer active" } });
        return;
      }
      const strangerId = room.participants.find((id) => id !== sessionId);
      if (strangerId) {
        await Session.updateOne({ _id: sessionId }, { $addToSet: { blockedSessionIds: strangerId } });
      }
      await endActiveRoom(parsed.data.roomId, io, sessionId, "blocked");
      messagesByRoom.delete(parsed.data.roomId);
      acknowledge?.({ success: true });
    });

    socket.on("user:report", async (payload, acknowledge) => {
      const lastReportAt = recentReportsBySession.get(sessionId) ?? 0;
      if (Date.now() - lastReportAt < 30_000) {
        acknowledge?.({ success: false, error: { message: "Please wait before submitting another report" } });
        return;
      }
      const action = roomActionSchema.safeParse({ roomId: payload?.roomId });
      const report = reportSchema.safeParse({ reason: payload?.reason, description: payload?.description ?? "" });
      if (!action.success || !report.success) {
        acknowledge?.({ success: false, error: { message: "Select a valid report reason" } });
        return;
      }
      const room = await Room.findOne({
        roomId: action.data.roomId,
        status: "active",
        participants: sessionId
      }).select("participants");
      if (!room) {
        acknowledge?.({ success: false, error: { message: "Chat room is no longer active" } });
        return;
      }
      const reportedSessionId = room.participants.find((id) => id !== sessionId);
      const evidence = (messagesByRoom.get(action.data.roomId) ?? [])
        .filter((message) => message.senderSessionId === reportedSessionId)
        .slice(-5)
        .map(({ content, sentAt }) => ({ content, sentAt: new Date(sentAt) }));
      await Report.create({
        reporterSessionReference: sessionId,
        reportedSessionReference: reportedSessionId,
        roomId: action.data.roomId,
        reason: report.data.reason,
        description: report.data.description,
        evidence
      });
      recentReportsBySession.set(sessionId, Date.now());
      await endActiveRoom(action.data.roomId, io, sessionId, "reported");
      messagesByRoom.delete(action.data.roomId);
      acknowledge?.({ success: true });
    });

    socket.on("disconnect", async () => {
      clearInterval(heartbeat);
      connectionsBySession.get(sessionId)?.delete(socket.id);
      if (connectionsBySession.get(sessionId)?.size) return;
      connectionsBySession.delete(sessionId);
      recentMessageIds.delete(sessionId);
      recentSendsBySession.delete(sessionId);
      const session = await Session.findById(sessionId).select("status currentRoomId");
      if (!session) return;
      if (session.status === "waiting") {
        await Session.updateOne({ _id: sessionId }, { $set: { status: "available" } });
      } else if (session.currentRoomId) {
        const roomId = session.currentRoomId;
        await endActiveRoom(roomId, io, sessionId, "disconnected");
        messagesByRoom.delete(roomId);
      }
    });
  });
}
