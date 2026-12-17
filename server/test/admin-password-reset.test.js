import test from "node:test";
import assert from "node:assert/strict";
import { forgotPasswordSchema, resetPasswordSchema } from "../src/validators/adminPasswordReset.js";

test("forgot password accepts and normalizes a valid email", () => {
  const parsed = forgotPasswordSchema.parse({ email: "  ADMIN@example.com " });
  assert.equal(parsed.email, "ADMIN@example.com");
});

test("password reset requires a sufficiently long password and a valid token shape", () => {
  const valid = resetPasswordSchema.safeParse({
    token: "a".repeat(43),
    newPassword: "a-strong-password"
  });
  const shortPassword = resetPasswordSchema.safeParse({
    token: "a".repeat(43),
    newPassword: "short"
  });
  const shortToken = resetPasswordSchema.safeParse({
    token: "too-short",
    newPassword: "a-strong-password"
  });

  assert.equal(valid.success, true);
  assert.equal(shortPassword.success, false);
  assert.equal(shortToken.success, false);
});
