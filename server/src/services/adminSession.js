import { createHmac, timingSafeEqual } from "node:crypto";

export function signAdminSession(adminId, token, expiresAt, secret, sessionVersion = 0) {
  return createHmac("sha256", secret)
    .update(`${adminId}.${expiresAt}.${token}.${sessionVersion}`)
    .digest("hex");
}

export function verifyAdminSignature(expected, actual) {
  if (!expected || !actual) return false;
  const expectedBuffer = Buffer.from(expected, "hex");
  const actualBuffer = Buffer.from(actual, "hex");
  return expectedBuffer.length === actualBuffer.length && timingSafeEqual(expectedBuffer, actualBuffer);
}
