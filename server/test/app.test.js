import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";

test("GET /api/v1 returns foundation metadata", async () => {
  const response = await request(createApp()).get("/api/v1");

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.status, "initialized");
});

test("unknown API routes use the consistent error format", async () => {
  const response = await request(createApp()).get("/api/v1/missing");

  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
  assert.equal(response.body.error.code, "NOT_FOUND");
});
