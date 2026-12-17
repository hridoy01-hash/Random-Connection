import http from "node:http";
import { Server as SocketIOServer } from "socket.io";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { Room } from "./models/Room.js";
import { Session } from "./models/Session.js";
import { bootstrapAdmin } from "./controllers/adminController.js";
import { attachChatSockets } from "./sockets/chatSocket.js";
import { expireTemporaryBans } from "./jobs/expireTemporaryBans.js";

async function start() {
  await connectDatabase();
  await bootstrapAdmin();
  await Room.updateMany(
    { status: "active" },
    { $set: { status: "ended", endedAt: new Date() } }
  );
  await Session.updateMany(
    { status: { $in: ["active", "waiting"] } },
    { $set: { status: "available", currentRoomId: null } }
  );
  await expireTemporaryBans();

  const app = createApp();
  const httpServer = http.createServer(app);
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true
    },
    pingTimeout: 20_000,
    pingInterval: 25_000
  });

  app.set("io", io);
  attachChatSockets(io);
  const banExpiryInterval = setInterval(() => {
    expireTemporaryBans().catch((error) => console.error("Temporary ban expiry failed:", error.message));
  }, 60_000);
  banExpiryInterval.unref();

  httpServer.listen(env.PORT, () => {
    console.log(`Server listening on http://localhost:${env.PORT}`);
  });

  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}; shutting down gracefully`);
    clearInterval(banExpiryInterval);

    io.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });

    setTimeout(() => process.exit(1), 10_000).unref();
  }

  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
}

start().catch((error) => {
  console.error("Fatal startup error:", error);
  process.exit(1);
});
