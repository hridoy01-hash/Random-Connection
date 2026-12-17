import { z } from "zod";

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(254)
}).strict();

export const resetPasswordSchema = z.object({
  token: z.string().min(32).max(128),
  newPassword: z.string().min(12).max(200)
}).strict();
