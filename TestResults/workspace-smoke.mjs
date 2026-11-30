import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import mongoose from "../backend/node_modules/mongoose/index.js";
import memoryServer from "../backend/node_modules/mongodb-memory-server/index.js";
import { startCombinedServer } from "../server.mjs";
import User from "../backend/models/User.js";
import Job from "../backend/models/Job.js";
import Application from "../backend/models/Application.js";

process.env.JWT_SECRET = "workspace-browser-test-secret-at-least-32-characters";
process.env.COHERE_API_KEY = "test-only";
const originalFetch = globalThis.fetch;
globalThis.fetch = (url, options) => {
  if (String(url) !== "https://api.cohere.com/v2/chat") return originalFetch(url, options);
  const { messages } = JSON.parse(options.body);
  return Response.json({ message: { content: [{ type: "text", text: "Received: " + messages.at(-1).content }] } });
};
const database = await memoryServer.MongoMemoryServer.create({ binary: { downloadDir: fileURLToPath(new URL("../backend/node_modules/.cache/mongodb-memory-server/", import.meta.url)) } });
let stopServer, browser;
const origin = process.env.TEST_APP_URL || "http://127.0.0.1:3100";
const errors = [];
const pages = [];
async function nav(page, name, mobile) {
  if (mobile) await page.getByRole("button", { name: "Toggle navigation menu" }).click();
  await page.getByRole("navigation").getByRole("button", { name, exact: true }).click();
}
async function capture(page, name) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `Overflow on ${name}`);
  await page.screenshot({ path: `TestResults/mission3-${name}.png`, fullPage: true });
}
async function submitDialog(page, name) {
  await page.getByRole("dialog").getByRole("button", { name, exact: true }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
}
async function createAccount(name, role, context) {
  const email = `${name}@example.com`; const password = "Launch123!";
  const response = await fetch(`${origin}/api/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, username: name, password, role, name: `${role === "startup" ? "Company" : "Mentor"} ${name}`, ...(role === "mentor" ? { skills: ["Node.js"], desc: "A startup mentor." } : {}) }) });
  assert.equal(response.status, 201);
  const login = await context.request.post(`${origin}/api/auth/login`, { data: { email, password } });
  assert.equal(login.status(), 200);
  return (await login.json()).user;
}

try {
  await mongoose.connect(database.getUri());
  await Promise.all([User.init(), Job.init(), Application.init()]);
  stopServer = await startCombinedServer({ port: Number(new URL(origin).port), hostname: new URL(origin).hostname, dev: false, connect: false });
  browser = await chromium.launch({ channel: "msedge", headless: true });
  for (const [size, width, height] of [["desktop", 1440, 1000], ["mobile", 390, 844]]) {
    const mobile = width < 900;
    const companyContext = await browser.newContext({ viewport: { width, height } });
    const mentorContext = await browser.newContext({ viewport: { width, height } });
    const company = await createAccount(`company-${size}`, "startup", companyContext);
    const mentor = await createAccount(`mentor-${size}`, "mentor", mentorContext);
    const companyPage = await companyContext.newPage(); const mentorPage = await mentorContext.newPage();
    pages.push(companyPage, mentorPage);
    for (const page of [companyPage, mentorPage]) page.on("pageerror", (error) => errors.push(error.message));

    await companyPage.goto(`${origin}/dashboard`);
    await companyPage.getByRole("heading", { name: "Startup Dashboard", exact: true }).waitFor();
    assert.equal(await companyPage.getByRole("button", { name: "Open Jobs", exact: true }).count(), 0);
    await capture(companyPage, `startup-${size}`);
    await mentorPage.goto(`${origin}/dashboard`);
    await mentorPage.getByRole("heading", { name: "Mentor Dashboard", exact: true }).waitFor();
    await mentorPage.getByRole("button", { name: "Chat with Cohere" }).click();
    await mentorPage.getByLabel("Chat message").fill("How do I apply?");
    await mentorPage.getByRole("button", { name: "Send", exact: true }).click();
    await mentorPage.getByRole("log").getByText("Received: How do I apply?", { exact: false }).last().waitFor();
    await mentorPage.getByRole("button", { name: "Close chat" }).click();
    assert.equal(await mentorPage.getByRole("button", { name: /Create New Job/ }).count(), 0);
    assert.equal(await mentorPage.getByRole("button", { name: "Mentors", exact: true }).count(), 0);
    await capture(mentorPage, `mentor-${size}`);

    // Real job creation and edit from the startup interface.
    await companyPage.getByRole("button", { name: /Create New Job/ }).click();
    await companyPage.getByLabel("Job Title", { exact: true }).fill(`Engineering ${size}`);
    await companyPage.getByLabel("Description", { exact: true }).fill("Build Node.js and React applications with our startup team.");
    await companyPage.getByLabel("Required Skills (comma separated)").fill("Node.js, React");
    await capture(companyPage, `create-job-${size}`);
    await submitDialog(companyPage, "Save Job");
    await nav(companyPage, "Your Jobs", mobile);
    const openCard = companyPage.locator(".workspace-job-card").filter({ has: companyPage.getByRole("heading", { name: `Engineering ${size}`, exact: true }) });
    await openCard.getByRole("button", { name: "Edit Job" }).click();
    await companyPage.getByLabel("Job Title", { exact: true }).fill(`Engineering Mentor ${size}`);
    await submitDialog(companyPage, "Save Job");
    assert.ok(await Job.exists({ companyId: company.id, title: `Engineering Mentor ${size}` }));

    // Mentor applies, edits the message, and the startup accepts.
    await mentorPage.reload();
    await mentorPage.getByRole("heading", { name: "Mentor Dashboard", exact: true }).waitFor();
    await nav(mentorPage, "Open Jobs", mobile);
    const mentorCard = mentorPage.locator(".workspace-job-card").filter({ has: mentorPage.getByRole("heading", { name: `Engineering Mentor ${size}`, exact: true }) });
    await mentorCard.getByRole("button", { name: "Apply for Job" }).click();
    await mentorPage.getByLabel("Message (optional)").fill("I can help your engineering team.");
    await submitDialog(mentorPage, "Send Application");
    await nav(mentorPage, "My Applications", mobile);
    await mentorPage.getByRole("button", { name: "Edit Message", exact: true }).click();
    await mentorPage.getByLabel("Message (optional)").fill("I can mentor Node.js and React delivery.");
    await submitDialog(mentorPage, "Save Message");
    assert.equal((await Application.findOne({ mentorId: mentor.id })).message, "I can mentor Node.js and React delivery.");
    await companyPage.reload();
    await companyPage.getByRole("heading", { name: "Startup Dashboard", exact: true }).waitFor();
    await nav(companyPage, "Applications", mobile);
    const acceptance = companyPage.waitForResponse((response) => response.request().method() === "PATCH" && response.url().includes("/api/applications/"));
    await companyPage.getByRole("button", { name: "Accept", exact: true }).click();
    const acceptanceResponse = await acceptance;
    assert.equal(acceptanceResponse.status(), 200, await acceptanceResponse.text());
    await companyPage.getByLabel("Work status", { exact: true }).waitFor();
    await capture(companyPage, `applications-${size}`);
    await mentorPage.reload();
    await mentorPage.getByRole("heading", { name: "Assigned Jobs", exact: true }).waitFor();
    await mentorPage.getByLabel(`Work status for Engineering Mentor ${size}`).selectOption("done");
    await mentorPage.getByRole("status").filter({ hasText: "Work status updated." }).waitFor();
    await mentorPage.reload();
    assert.equal(await mentorPage.getByLabel(`Work status for Engineering Mentor ${size}`).inputValue(), "done");
    await capture(mentorPage, `assigned-work-${size}`);

    // Direct offers stay out of the open jobs catalog, and only the mentor responds.
    await nav(companyPage, "Your Jobs", mobile);
    await companyPage.getByRole("button", { name: /Create New Job/ }).click();
    await companyPage.getByLabel("Job Title", { exact: true }).fill(`Private Strategy ${size}`);
    await companyPage.getByLabel("Description", { exact: true }).fill("Help shape our confidential roadmap.");
    await companyPage.getByLabel("Job Visibility").selectOption("Direct");
    await submitDialog(companyPage, "Save Job");
    const directCard = companyPage.locator(".workspace-job-card").filter({ has: companyPage.getByRole("heading", { name: `Private Strategy ${size}`, exact: true }) });
    await directCard.getByRole("button", { name: "Offer to Mentor" }).click();
    await companyPage.getByRole("dialog").getByLabel("Mentor", { exact: true }).selectOption(mentor.id);
    await companyPage.getByLabel("Message (optional)").fill("We would like to work with you.");
    await capture(companyPage, `offer-job-${size}`);
    await submitDialog(companyPage, "Send Job Offer");
    await mentorPage.reload();
    await mentorPage.getByRole("heading", { name: "Incoming Job Offers", exact: true }).waitFor();
    await nav(mentorPage, "Open Jobs", mobile);
    assert.equal(await mentorPage.getByRole("heading", { name: `Private Strategy ${size}`, exact: true }).count(), 0);
    await nav(mentorPage, "My Applications", mobile);
    const offer = mentorPage.locator(".workspace-application-list > article").filter({ has: mentorPage.getByRole("heading", { name: `Private Strategy ${size}`, exact: true }) });
    await offer.getByRole("button", { name: "Accept", exact: true }).click();
    await offer.getByLabel("Work status", { exact: true }).waitFor();
    const direct = await Job.findOne({ companyId: company.id, title: `Private Strategy ${size}` });
    assert.ok((await User.findById(mentor.id)).acceptedJobs.some((id) => id.equals(direct._id)));

    // Profile persistence and real mentor directory data.
    await nav(mentorPage, "My Profile", mobile);
    await mentorPage.getByLabel("Skills (comma separated)").fill("Node.js, React, Product strategy");
    await mentorPage.getByLabel("About You").fill("I turn startup goals into practical engineering plans.");
    await mentorPage.getByRole("button", { name: "Save Profile", exact: true }).click();
    await mentorPage.getByRole("status").filter({ hasText: "Profile saved." }).waitFor();
    await mentorPage.reload();
    await nav(mentorPage, "My Profile", mobile);
    assert.equal(await mentorPage.getByLabel("About You").inputValue(), "I turn startup goals into practical engineering plans.");
    await companyPage.reload();
    await companyPage.getByRole("heading", { name: "Startup Dashboard", exact: true }).waitFor();
    await nav(companyPage, "Mentors", mobile);
    await companyPage.locator(".workspace-job-card").filter({ has: companyPage.getByRole("heading", { name: mentor.name, exact: true }) }).getByText("I turn startup goals into practical engineering plans.", { exact: true }).waitFor();
    await capture(companyPage, `mentors-${size}`);

    // Deleting an accepted job removes its applications and references after reload.
    await nav(companyPage, "Your Jobs", mobile);
    companyPage.once("dialog", (dialog) => dialog.accept());
    await companyPage.locator(".workspace-job-card").filter({ has: companyPage.getByRole("heading", { name: `Private Strategy ${size}`, exact: true }) }).getByRole("button", { name: "Delete Job", exact: true }).click();
    await companyPage.getByRole("status").filter({ hasText: "Job deleted." }).waitFor();
    await companyPage.reload();
    assert.equal(await Job.findById(direct._id), null);
    assert.equal(await Application.countDocuments({ jobId: direct._id }), 0);
    assert.ok(!(await User.findById(mentor.id)).acceptedJobs.some((id) => id.equals(direct._id)));
    console.log(`${size}: distinct dashboards, job CRUD, mentor application, message edit, acceptance, saved progress, private offer, profile and deletion cleanup passed.`);
    await companyContext.close(); await mentorContext.close();
  }
  assert.deepEqual(errors, []);
} catch (error) {
  process.exitCode = 1;
  for (const [index, page] of pages.entries()) if (!page.isClosed()) {
    await page.screenshot({ path: `TestResults/mission3-failure-${index}.png`, fullPage: true });
    console.log(`Failure page ${index}:`, await page.locator("body").innerText());
  }
  throw error;
} finally {
  await browser?.close();
  await stopServer?.();
  await mongoose.disconnect();
  await database.stop();
}
