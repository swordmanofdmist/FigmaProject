import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app.js";
import User from "../models/User.js";

let database;
let server;
let baseUrl;
process.env.JWT_SECRET = "test-only-secret-at-least-32-characters-long";

before(async () => {
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await User.init();
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/auth`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  await database?.stop();
});

async function post(path, body) {
  const response = await fetch(`${baseUrl}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { response, data: await response.json() };
}

const account = { email: "founder@example.com", username: "founder", password: "Launch123!", role: "startup", name: "Test Startup" };

test("register persists the account and hashes the password", async () => {
  const { response, data } = await post("register", account);
  assert.equal(response.status, 201);
  assert.equal(data.user.role, "startup");
  assert.equal(data.user.password, undefined);
  const stored = await User.findOne({ email: account.email }).select("+password");
  assert.notEqual(stored.password, account.password);
  assert.equal(await bcrypt.compare(account.password, stored.password), true);
  assert.equal(stored.name, "Test Startup");
});

test("duplicate emails and usernames return 409", async () => {
  assert.equal((await post("register", { ...account, email: "FOUNDER@EXAMPLE.COM", username: "another" })).response.status, 409);
  assert.equal((await post("register", { ...account, email: "another@example.com" })).response.status, 409);
});

test("invalid input, unsafe roles and weak passwords return 400", async () => {
  for (const invalid of [
    { ...account, password: "short" },
    { ...account, password: "a".repeat(73) + "1" },
    { ...account, password: "founder123!" },
    { ...account, role: "admin" },
    { ...account, email: "invalid" },
    { ...account, username: "has spaces" },
    { ...account, email: { $ne: null } },
    {},
  ]) assert.equal((await post("register", invalid)).response.status, 400);
});

test("mentor registration and case-insensitive login work", async () => {
  const mentor = { email: "guide@example.com", username: "guide", password: "Launch123!", role: "mentor", name: "Test Mentor" };
  assert.equal((await post("register", mentor)).response.status, 201);
  const { response, data } = await post("login", { email: "GUIDE@EXAMPLE.COM", password: mentor.password });
  assert.equal(response.status, 200);
  assert.equal(data.user.role, "mentor");
});

test("registration rejects malformed optional profile fields without saving an account", async () => {
  for (const fields of [{ name: 123 }, { phone: {} }, { mentorEmail: "invalid" },
    { role: "mentor", skills: null }, { role: "mentor", skills: [123] }, { role: "mentor", desc: [] }]) {
    const result = await post("register", { ...account, email: "invalid-profile@example.com", username: "invalid-profile", ...fields });
    assert.equal(result.response.status, 400);
  }
  assert.equal(await User.exists({ email: "invalid-profile@example.com" }), null);
});

test("health reports readiness and database outages fail promptly", async () => {
  const healthUrl = baseUrl.replace("/auth", "/health");
  assert.equal((await fetch(healthUrl)).status, 200);
  const uri = database.getUri();
  await mongoose.disconnect();
  try {
    assert.equal((await fetch(healthUrl)).status, 503);
    assert.equal((await post("register", account)).response.status, 503);
  } finally {
    await mongoose.connect(uri);
  }
});

test("login returns a signed token and an HttpOnly cookie", async () => {
  const { response, data } = await post("login", { email: account.email, password: account.password });
  assert.equal(response.status, 200);
  const payload = jwt.verify(data.token, process.env.JWT_SECRET);
  assert.equal(payload.sub, data.user.id);
  assert.equal(payload.role, "startup");
  assert.ok(payload.exp > payload.iat);
  assert.match(response.headers.get("set-cookie"), /HttpOnly/);
  assert.match(response.headers.get("set-cookie"), /SameSite=Lax/);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const protectedResponse = await fetch(`${baseUrl}/me`, { headers: { Authorization: `Bearer ${data.token}` } });
  assert.equal(protectedResponse.status, 200);
  assert.equal((await protectedResponse.json()).user.password, undefined);
  const cookieResponse = await fetch(`${baseUrl}/me`, { headers: { Cookie: response.headers.get("set-cookie").split(";")[0] } });
  assert.equal(cookieResponse.status, 200);
});

test("incorrect credentials and invalid or expired tokens are rejected", async () => {
  assert.equal((await post("login", { email: account.email, password: "wrong" })).response.status, 401);
  assert.equal((await post("login", { email: "missing@example.com", password: "wrong" })).response.status, 401);
  assert.equal((await post("login", {})).response.status, 400);
  const expired = jwt.sign({ sub: new mongoose.Types.ObjectId().toString() }, process.env.JWT_SECRET, { expiresIn: -1 });
  for (const token of ["", "invalid", expired]) {
    assert.equal((await fetch(`${baseUrl}/me`, { headers: { Authorization: `Bearer ${token}` } })).status, 401);
  }
});

test("logout clears the session cookie", async () => {
  const { response } = await post("logout", {});
  assert.equal(response.status, 200);
  assert.match(response.headers.get("set-cookie"), /mentor_token=;/);
  assert.match(response.headers.get("set-cookie"), /Expires=Thu, 01 Jan 1970/);
});

test("malformed JSON returns a helpful error", async () => {
  const response = await fetch(`${baseUrl}/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, "Invalid or oversized request body.");
});
