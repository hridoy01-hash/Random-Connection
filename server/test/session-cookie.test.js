import test from "node:test";
import assert from "node:assert/strict";
import { sessionCookieOptions } from "../src/services/sessionService.js";

test("production guest cookies support credentialed cross-origin HTTPS requests", () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";

  try {
    const options = sessionCookieOptions();
    assert.equal(options.sameSite, "none");
    assert.equal(options.secure, true);
    assert.equal(options.httpOnly, true);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});
