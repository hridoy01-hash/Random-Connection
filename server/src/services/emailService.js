import nodemailer from "nodemailer";
import { env } from "../config/env.js";

export async function sendAdminPasswordResetEmail(to, resetUrl) {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.SMTP_FROM) {
    throw new Error("Password reset email is not configured");
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD
    }
  });

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to,
    subject: "Reset your OtherSide admin password",
    text: `Use this one-time link to reset your admin password. It expires in 15 minutes:\n\n${resetUrl}\n\nIf you did not request this, ignore this email.`,
    html: `<p>Use this one-time link to reset your OtherSide admin password. It expires in 15 minutes.</p><p><a href="${resetUrl}">Reset admin password</a></p><p>If you did not request this, ignore this email.</p>`
  });
}
