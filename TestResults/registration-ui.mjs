import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const [name, width, height, role] of [["desktop", 1440, 1024, "Startup"], ["mobile", 390, 844, "Mentor"]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    let requests = 0;
    let submitted;
    await page.route("**/api/auth/register", async (route) => {
      requests++;
      submitted = route.request().postDataJSON();
      await route.fulfill({ status: requests === 1 ? 503 : 201, contentType: "application/json", body: JSON.stringify({ message: requests === 1 ? "Service unavailable" : "Account created" }) });
    });
    await page.goto("http://127.0.0.1:3000/register", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: role, exact: true }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("alert").filter({ hasText: "Enter a valid email address." }).waitFor();
    await page.getByLabel("Email", { exact: true }).fill("semos@example.com");
    await page.getByLabel("Username", { exact: true }).fill("semos");
    await page.getByLabel("Password", { exact: true }).fill("Semos2027!");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("alert").filter({ hasText: "does not contain your username" }).waitFor();
    await page.getByLabel("Password", { exact: true }).fill("Launch123!");
    await page.getByRole("button", { name: "Show password", exact: true }).click();
    assert.equal(await page.getByLabel("Password", { exact: true }).getAttribute("type"), "text");
    assert.equal(await page.getByLabel("Password", { exact: true }).inputValue(), "Launch123!");
    await page.getByRole("button", { name: "Hide password", exact: true }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("button", { name: "Back to account details" }).click();
    assert.equal(await page.getByLabel("Password", { exact: true }).inputValue(), "Launch123!");
    await page.getByRole("button", { name: "Continue", exact: true }).click();

    await page.getByRole("button", { name: "Register", exact: true }).click();
    await page.getByRole("alert").filter({ hasText: role === "Startup" ? "Enter your startup name." : "Enter your full name." }).waitFor();
    await page.getByLabel(role === "Startup" ? "Startup Name" : "Full Name", { exact: true }).fill(`Registration ${role}`);
    if (role === "Startup") {
      await page.getByRole("button", { name: "Register", exact: true }).click();
      await page.getByRole("alert").filter({ hasText: "legal representative" }).waitFor();
      await page.getByLabel(/Legal Representative/).fill("Test Founder");
      await page.getByRole("button", { name: "Register", exact: true }).click();
      await page.getByRole("alert").filter({ hasText: "business address" }).waitFor();
      await page.getByLabel(/Registered Business Adress/).fill("123 Test Street");
      await page.getByLabel("Invite Mentors via email").fill("invalid");
      await page.getByRole("button", { name: "Register", exact: true }).click();
      await page.getByRole("alert").filter({ hasText: "valid mentor email" }).waitFor();
      await page.getByLabel("Invite Mentors via email").fill("");
    }
    await page.getByRole("checkbox").uncheck();
    await page.getByRole("button", { name: "Register", exact: true }).click();
    await page.getByRole("alert").filter({ hasText: "Accept the terms" }).waitFor();
    assert.equal(requests, 0);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Register", exact: true }).click();
    await page.getByRole("alert").filter({ hasText: "Cannot reach the account service" }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Register", exact: true }).isEnabled(), true);
    await page.screenshot({ path: `TestResults/registration-fixed-${name}.png`, fullPage: true });
    await page.getByRole("button", { name: "Register", exact: true }).click();
    await page.getByRole("heading", { name: "YOUR ACCOUNT IS READY!" }).waitFor();
    assert.equal(submitted.password, "Launch123!");
    assert.equal(submitted.email, "semos@example.com");
    assert.equal(submitted.role, role.toLowerCase());
    assert.equal(requests, 2);
    assert.deepEqual(errors, []);
    console.log(`${name}: working JavaScript, password visibility and preservation, missing-field feedback, terms, failed request retry and successful registration passed.`);
    await page.close();
  }
  if (process.argv.includes("--live")) await import("./registration-live.mjs");
} finally {
  await browser.close();
}
