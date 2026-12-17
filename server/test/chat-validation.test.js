import test from "node:test";
import assert from "node:assert/strict";
import { messageSchema, reportSchema } from "../src/validators/chat.js";
import { signAdminSession, verifyAdminSignature } from "../src/services/adminSession.js";

test("message validation trims text and enforces a non-empty bounded body", () => {
  const clientMessageId = "77b13c7b-4367-4c0a-a7db-20a880dd9380";
  assert.equal(messageSchema.parse({ clientMessageId, content: "  hello  " }).content, "hello");
  assert.equal(messageSchema.safeParse({ clientMessageId, content: "   " }).success, false);
  assert.equal(messageSchema.safeParse({ clientMessageId, content: "a".repeat(1001) }).success, false);
});

test("report validation accepts only supported reasons", () => {
  assert.equal(reportSchema.safeParse({ reason: "harassment" }).success, true);
  assert.equal(reportSchema.safeParse({ reason: "not-a-reason" }).success, false);
});

test("admin session signatures are bound to their cookie values", () => {
  const signature = signAdminSession("admin-id", "nonce", 2_000_000_000_000, "test-secret");
  assert.equal(verifyAdminSignature(signature, signature), true);
  assert.equal(verifyAdminSignature(signature, "00".repeat(32)), false);
  assert.notEqual(
    signAdminSession("admin-id", "nonce", 2_000_000_000_000, "test-secret", 1),
    signature
  );
});
