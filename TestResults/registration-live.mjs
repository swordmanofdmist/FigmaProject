import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import dotenv from "../backend/node_modules/dotenv/lib/main.js";
import mongoose from "../backend/node_modules/mongoose/index.js";
import bcrypt from "../backend/node_modules/bcryptjs/index.js";
import User from "../backend/models/User.js";

dotenv.config({ path: fileURLToPath(new URL("../backend/.env", import.meta.url)), quiet: true });
const account = { email: "registration-check@example.com", username: "registration-check", password: "Launch456!", name: "Registration Check Startup" };
let browser;
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  let user = await User.findOne({ email: account.email }).select("+password");
  if (!user) {
    await page.goto("http://127.0.0.1:3000/register", { waitUntil: "networkidle" });
    await page.getByLabel("Email", { exact: true }).fill(account.email);
    await page.getByLabel("Username", { exact: true }).fill(account.username);
    await page.getByLabel("Password", { exact: true }).fill(account.password);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByLabel("Startup Name", { exact: true }).fill(account.name);
    await page.getByLabel(/Legal Representative/).fill("Registration Check User");
    await page.getByLabel(/Registered Business Adress/).fill("Test Address, Skopje");
    await page.getByRole("checkbox").check();
    const registration = page.waitForResponse((response) => response.url().endsWith("/api/auth/register"));
    await page.getByRole("button", { name: "Register", exact: true }).click();
    assert.equal((await registration).status(), 201);
    await page.getByRole("heading", { name: "YOUR ACCOUNT IS READY!" }).waitFor();
    user = await User.findOne({ email: account.email }).select("+password");
  }
  assert.equal(await bcrypt.compare(account.password, user.password), true);
  assert.notEqual(user.password, account.password);
  await page.goto("http://127.0.0.1:3000/login", { waitUntil: "networkidle" });
  await page.getByLabel("Email", { exact: true }).fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.getByRole("heading", { name: "WELCOME BACK!" }).waitFor();
  await page.getByRole("link", { name: "Open dashboard" }).click();
  await page.getByRole("heading", { name: "Assigned Jobs", exact: true }).waitFor();
  assert.equal(await page.locator(".dashboard-company").textContent(), account.name);
  await page.getByRole("button", { name: /Logout/ }).click();
  await page.waitForURL("**/login");
  assert.deepEqual(errors, []);
  console.log("Live browser registration to Atlas, saved password hash, login with the exact entered password, dashboard access and logout passed.");
} finally {
  await browser?.close();
  await mongoose.disconnect();
}
