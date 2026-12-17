import test from "node:test";
import assert from "node:assert/strict";
import { sessionCookieOptions } from "../src/services/sessionService.js";
import { env } from "../src/config/env.js";

test("HTTPS frontend origins use secure cross-origin guest cookies", () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousClientUrl = env.CLIENT_URL;
  process.env.NODE_ENV = "development";
  env.CLIENT_URL = "https://frontend.example";

  try {
    const options = sessionCookieOptions();
    assert.equal(options.sameSite, "none");
    assert.equal(options.secure, true);
    assert.equal(options.httpOnly, true);
  } finally {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
    env.CLIENT_URL = previousClientUrl;
  }
});
