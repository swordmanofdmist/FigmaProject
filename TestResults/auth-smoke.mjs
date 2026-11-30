import { chromium } from "playwright";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import mongoose from "../backend/node_modules/mongoose/index.js";
import memoryServer from "../backend/node_modules/mongodb-memory-server/index.js";
import { startCombinedServer } from "../server.mjs";
import User from "../backend/models/User.js";

if (process.argv.includes("--workspace")) {
  await import("./workspace-smoke.mjs");
  process.exit(0);
}

if (process.argv.includes("--live")) {
  await import("./live-auth.mjs");
  process.exit(0);
}

const origin = process.env.TEST_APP_URL || "http://127.0.0.1:3100";
process.env.JWT_SECRET = "browser-test-secret-at-least-32-characters-long";
const database = await memoryServer.MongoMemoryServer.create({
  binary: { downloadDir: fileURLToPath(new URL("../backend/node_modules/.cache/mongodb-memory-server/", import.meta.url)) },
});
let stopServer;
let browser;

try {
  await mongoose.connect(database.getUri());
  await User.init();
  stopServer = await startCombinedServer({ port: Number(new URL(origin).port), hostname: new URL(origin).hostname, dev: false, connect: false });
  browser = await chromium.launch({ channel: "msedge", headless: true });

  for (const [name, width, height, role] of [["desktop", 1440, 1024, "Startup"], ["mobile", 390, 844, "Mentor"]]) {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const email = `browser-${name}@example.com`;
    const username = `browser-${name}`;
    const password = "Launch123!";

    await page.goto(origin);
    await page.getByRole("heading", { name: /Grow your StartUp!/ }).waitFor();
    if (width >= 900) await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "About" }).click();
    else await page.goto(`${origin}/about`);
    await page.waitForURL("**/about");
    assert.equal(new URL(page.url()).pathname, "/about");
    await page.getByRole("heading", { name: "Meet our team members" }).waitFor();
    if (width >= 900) await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Contact" }).click();
    else await page.goto(`${origin}/contact`);
    await page.waitForURL("**/contact");
    assert.equal(new URL(page.url()).pathname, "/contact");
    await page.getByRole("heading", { name: "Let's Talk!" }).waitFor();
    await page.getByPlaceholder("Full Name").fill(`Browser ${role}`);
    await page.getByPlaceholder("Email adress").fill(email);
    await page.getByPlaceholder("Your message").fill("Browser route check.");
    await page.getByRole("button", { name: "SEND MESSAGE" }).click();
    await page.getByRole("status").filter({ hasText: "Thanks! Your message has been sent." }).waitFor();
    if (width >= 900) await page.getByRole("link", { name: "Login", exact: true }).first().click();
    else await page.goto(`${origin}/login`);
    await page.waitForURL("**/login");
    assert.equal(new URL(page.url()).pathname, "/login");
    await page.getByRole("link", { name: "Register." }).click();
    await page.waitForURL("**/register");
    assert.equal(new URL(page.url()).pathname, "/register");

    await page.goto(`${origin}/dashboard`);
    assert.equal(new URL(page.url()).pathname, "/login");
    await page.goto(`${origin}/register`);
    await page.getByRole("button", { name: role, exact: true }).click();
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Username", { exact: true }).fill(username);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.screenshot({ path: `TestResults/mission2-register-${name}.png`, fullPage: true });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByLabel(role === "Startup" ? "Startup Name" : "Full Name", { exact: true }).fill(`Browser ${role}`);
    if (role === "Startup") {
      await page.getByLabel(/Legal Representative/).fill("Test Founder");
      await page.getByLabel(/Registered Business Adress/).fill("123 Startup Street");
    }
    const registration = page.waitForResponse((response) => response.url().endsWith("/api/auth/register"));
    await page.getByRole("button", { name: "Register", exact: true }).click();
    assert.equal((await registration).status(), 201);
    await page.getByRole("heading", { name: "YOUR ACCOUNT IS READY!" }).waitFor();
    const stored = await User.findOne({ email });
    assert.equal(stored.username, username);
    assert.equal(stored.role, role.toLowerCase());

    await page.getByRole("link", { name: "Log in to your account" }).click();
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill("incorrect");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await page.getByRole("alert").filter({ hasText: "Incorrect email or password." }).waitFor();
    await page.getByLabel("Password", { exact: true }).fill(password);
    const login = page.waitForResponse((response) => response.url().endsWith("/api/auth/login"));
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    const loginResponse = await login;
    assert.equal(loginResponse.status(), 200);
    assert.equal((await loginResponse.json()).token.split(".").length, 3);
    await page.getByRole("heading", { name: "WELCOME BACK!" }).waitFor();
    assert.equal((await context.cookies()).find((cookie) => cookie.name === "mentor_token").httpOnly, true);
    await page.screenshot({ path: `TestResults/mission2-login-${name}.png`, fullPage: true });
    await page.getByRole("link", { name: "Open dashboard" }).click();
    await page.getByRole("heading", { name: "Assigned Jobs", exact: true }).waitFor();
    await page.getByRole("heading", { name: `${role} Dashboard`, exact: true }).waitFor();
    assert.equal(await page.locator(role === "Startup" ? ".dashboard-company > span:not(.workspace-avatar)" : ".dashboard-profile-name").textContent(), `Browser ${role}`);
    await page.reload();
    await page.getByRole("heading", { name: "Assigned Jobs", exact: true }).waitFor();
    await page.screenshot({ path: `TestResults/mission2-dashboard-${name}.png`, fullPage: true });
    if (width < 900) await page.getByRole("button", { name: "Toggle navigation menu" }).click();
    await page.getByRole("button", { name: /Logout/ }).click();
    await page.waitForURL("**/login");
    assert.equal((await context.cookies()).some((cookie) => cookie.name === "mentor_token"), false);
    await page.goto(`${origin}/dashboard`);
    assert.equal(new URL(page.url()).pathname, "/login");
    assert.deepEqual(errors, []);
    console.log(`${name}: registration, MongoDB persistence, invalid login, JWT, cookie, dashboard refresh and logout passed`);
    await context.close();
  }
} catch (error) {
  process.exitCode = 1;
  throw error;
} finally {
  await browser?.close();
  await stopServer?.();
  await mongoose.disconnect();
  await database.stop();
}

// A fresh process avoids sharing Next.js request internals across two servers.
if (!process.argv.includes("--auth-only")) execFileSync(process.execPath, [fileURLToPath(new URL("./workspace-smoke.mjs", import.meta.url))], { stdio: "inherit" });
