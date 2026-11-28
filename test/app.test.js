const assert = require("node:assert/strict");
const { test } = require("node:test");
const request = require("supertest");
const { createApp } = require("../src/app");

test("GET / serves the application", async () => {
  const response = await request(createApp()).get("/");

  assert.equal(response.status, 200);
  assert.match(response.headers["content-type"], /^text\/html/);
  assert.match(response.text, /production pipeline works/i);
});

test("GET /health reports a healthy service", async () => {
  const response = await request(createApp()).get("/health");

  assert.equal(response.status, 200);
  assert.equal(response.body.status, "ok");
  assert.equal(typeof response.body.uptimeSeconds, "number");
  assert.ok(Date.parse(response.body.timestamp));
});

test("unknown routes return JSON 404", async () => {
  const response = await request(createApp()).get("/missing");

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { error: "not_found" });
});
