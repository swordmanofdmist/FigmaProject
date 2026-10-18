import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import dotenv from "../backend/node_modules/dotenv/lib/main.js";
import mongoose from "../backend/node_modules/mongoose/index.js";
import bcrypt from "../backend/node_modules/bcryptjs/index.js";
import jwt from "../backend/node_modules/jsonwebtoken/index.js";
import User from "../backend/models/User.js";

dotenv.config({ path: fileURLToPath(new URL("../backend/.env", import.meta.url)), quiet: true });
const account = { email: "testuser@example.com", username: "semos-test", password: "Launch123!", name: "SEMOS Test Startup", role: "startup" };
const baseUrl = "http://127.0.0.1:3000";

async function post(path, data = {}, cookie = "") {
  return fetch(`${baseUrl}/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(20000),
  });
}

async function checkLoggedOut() {
  const response = await fetch(`${baseUrl}/dashboard`, { redirect: "manual", signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 307);
  assert.equal(response.headers.get("location"), "/login");
}

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  for (const path of ["/", "/about", "/contact", "/login", "/register"]) {
    assert.equal((await fetch(`${baseUrl}${path}`, { signal: AbortSignal.timeout(20000) })).status, 200);
  }
  await checkLoggedOut();
  console.log("Public pages load; the dashboard redirects visitors who are not logged in.");

  let user = await User.findOne({ email: account.email }).select("+password");
  if (!user) {
    const response = await post("register", { ...account, representative: "SEMOS Test User", address: "Test Address, Skopje", mentorEmail: "" });
    assert.equal(response.status, 201, (await response.json()).message);
    user = await User.findOne({ email: account.email }).select("+password");
    console.log("Created one startup test account using the application's registration API.");
  } else {
    console.log("Reusing the existing test account; no additional user created.");
  }
  assert.equal(user.username, account.username);
  assert.equal(user.name, account.name);
  assert.equal(user.role, "startup");
  assert.notEqual(user.password, account.password);
  assert.equal(await bcrypt.compare(account.password, user.password), true);
  assert.equal(mongoose.connection.name, "mentor_token");
  console.log("Verified the user and hashed password in Atlas: mentor_token.users.");

  assert.equal((await post("register", account)).status, 409);
  assert.equal((await post("login", { email: account.email, password: "incorrect" })).status, 401);
  assert.equal((await fetch(`${baseUrl}/api/auth/me`)).status, 401);
  console.log("Duplicate registration, wrong passwords and unauthenticated requests are rejected.");

  const login = await post("login", { email: account.email, password: account.password });
  assert.equal(login.status, 200);
  const data = await login.json();
  assert.equal(jwt.verify(data.token, process.env.JWT_SECRET).sub, user.id);
  assert.equal(data.user.password, undefined);
  const setCookie = login.headers.get("set-cookie");
  assert.match(setCookie, /HttpOnly/);
  const cookie = setCookie.split(";")[0];
  const me = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.email, account.email);
  for (let attempt = 0; attempt < 2; attempt++) {
    const dashboard = await fetch(`${baseUrl}/dashboard`, { headers: { Cookie: cookie }, signal: AbortSignal.timeout(20000) });
    assert.equal(dashboard.status, 200);
    assert.ok((await dashboard.text()).includes(account.name));
  }
  console.log("Login returns a valid signed JWT; the cookie allows dashboard access and a fresh page load.");

  const logout = await post("logout", {}, cookie);
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get("set-cookie"), /mentor_token=;/);
  assert.match(logout.headers.get("set-cookie"), /Expires=Thu, 01 Jan 1970/);
  await checkLoggedOut();
  console.log("Logout expires the session cookie; the dashboard requires login again.");
  console.log(`All live HTTP and MongoDB checks passed. Account retained: ${account.email} (${account.username}).`);
} finally {
  await mongoose.disconnect();
}
