import { Ban } from "../models/Ban.js";
import { Session } from "../models/Session.js";

export async function expireTemporaryBans() {
  const now = new Date();
  const expired = await Ban.find({
    status: "active",
    banType: "temporary",
    expiresAt: { $lte: now }
  }).select("_id sessionReference").limit(500);

  for (const ban of expired) {
    const updated = await Ban.updateOne(
      { _id: ban.id, status: "active", expiresAt: { $lte: now } },
      { $set: { status: "expired" } }
    );
    if (!updated.modifiedCount) continue;

    const remainingBan = await Ban.exists({
      sessionReference: ban.sessionReference,
      status: "active",
      $or: [{ banType: "permanent" }, { expiresAt: { $gt: now } }]
    });
    if (!remainingBan) {
      await Session.updateOne(
        { _id: ban.sessionReference, status: "banned" },
        { $set: { status: "available" } }
      );
    }
  }
}
