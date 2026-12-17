import { z } from "zod";

export const messageSchema = z.object({
  clientMessageId: z.string().uuid(),
  content: z.string().trim().min(1).max(1000)
}).strict();

export const reportSchema = z.object({
  reason: z.enum(["harassment", "abusive-language", "spam", "sexual-content", "scam", "threats", "other"]),
  description: z.string().trim().max(500).default("")
}).strict();

export const roomActionSchema = z.object({
  roomId: z.string().uuid()
}).strict();
