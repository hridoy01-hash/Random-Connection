import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  CLIENT_URL: z.string().url().transform((value) => new URL(value).origin).default("http://localhost:5173"),
  MONGODB_URI: z.string().min(1, "Set MONGODB_URI in the project .env file"),
  SESSION_SECRET: z.string().min(32).default("local-development-session-secret-change-before-deploy"),
  ADMIN_EMAIL: z.string().email().default("admin@localhost"),
  ADMIN_PASSWORD: z.string().min(12).optional()
}).superRefine((config, context) => {
  if (config.NODE_ENV === "production" && !process.env.SESSION_SECRET) {
    context.addIssue({
      code: "custom",
      path: ["SESSION_SECRET"],
      message: "SESSION_SECRET must be set in production"
    });
  }
  if (config.NODE_ENV === "production" && !config.ADMIN_PASSWORD) {
    context.addIssue({
      code: "custom",
      path: ["ADMIN_PASSWORD"],
      message: "ADMIN_PASSWORD must be set before production startup"
    });
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment configuration");
}

export const env = parsed.data;
