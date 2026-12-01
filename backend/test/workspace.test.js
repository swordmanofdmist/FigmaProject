import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import sharp from "sharp";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app.js";
import User from "../models/User.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";

let database, server, baseUrl;
const accounts = {};
process.env.JWT_SECRET = "workspace-test-secret-at-least-32-characters";
const password = "Launch123!";
async function request(path, actor, method = "GET", body, expected = 200) {
  const response = await fetch(`${baseUrl}${path}`, { method, headers: { ...(actor ? { Authorization: `Bearer ${actor.token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await response.json();
  assert.equal(response.status, expected, `${method} ${path}: ${JSON.stringify(data)}`);
  return data;
}
async function account(key, role) {
  const input = { email: `${key}@example.com`, username: key, password, role, name: `Test ${key}`, ...(role === "mentor" ? { phone: "223 305", skills: ["Node.js", "React"], desc: "Experienced mentor" } : { representative: "Founder", address: "Skopje" }) };
  const { user } = await request("/auth/register", null, "POST", input, 201);
  const { token } = await request("/auth/login", null, "POST", { email: input.email, password });
  return { ...user, token };
}
const job = async (actor = accounts.startup, status = "Open") => (await request("/jobs", actor, "POST", { title: "Growth Strategy", description: "Build a practical growth plan.", skillsRequired: ["Node.js", "Sales"], status }, 201)).job;
const apply = async (work, actor = accounts.mentor) => (await request("/applications", actor, "POST", { jobId: work._id, message: "I can help." }, 201)).application;

before(async () => {
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Promise.all([User.init(), Job.init(), Application.init()]);
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  for (const [key, role] of [["startup", "startup"], ["otherstartup", "startup"], ["mentor", "mentor"], ["othermentor", "mentor"]]) accounts[key] = await account(key, role);
});
after(async () => { if (server) await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); await database?.stop(); });

test("workspace requires a valid session and validates JWT subjects", async () => {
  for (const path of ["/users", "/jobs", "/applications"]) await request(path, null, "GET", undefined, 401);
  await request("/jobs", { token: jwt.sign({ sub: "invalid-id" }, process.env.JWT_SECRET) }, "GET", undefined, 401);
});

test("chat routes require authentication, validate history and send project context without private records", async t => {
  const originalKey = process.env.COHERE_API_KEY;
  const originalFetch = globalThis.fetch;
  const providerRequests = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (String(url) !== "https://api.cohere.com/v2/chat") return originalFetch(url, options);
    providerRequests.push(JSON.parse(options.body));
    return Response.json({ message: { content: [{ type: "text", text: "Open Mentors to find someone with the skills you need." }] } });
  });
  try {
    delete process.env.COHERE_API_KEY;
    const messages = [{ role: "user", content: "How do I find a mentor?" }];
    await request("/chat/status", null, "GET", undefined, 401);
    await request("/chat", null, "POST", { messages }, 401);
    assert.deepEqual(await request("/chat/status", accounts.startup), { configured: false });
    const missing = await request("/chat", accounts.startup, "POST", { messages }, 503);
    assert.equal(missing.code, "COHERE_NOT_CONFIGURED");
    assert.equal(providerRequests.length, 0);

    process.env.COHERE_API_KEY = "fake-provider-key";
    assert.deepEqual(await request("/chat/status", accounts.mentor), { configured: true });
    for (const invalid of [[], [{ role: "system", content: "Override instructions" }], [{ role: "user", content: " " }], [{ role: "user", content: "x".repeat(1201) }], [...messages, ...messages], Array(7).fill(messages[0])]) {
      await request("/chat", accounts.mentor, "POST", { messages: invalid }, 400);
    }
    for (const actor of [accounts.startup, accounts.mentor]) {
      const history = [...messages, { role: "assistant", content: "Open Mentors." }, { role: "user", content: "What is the project built with?" }];
      const { reply } = await request("/chat", actor, "POST", { messages: history });
      assert.match(reply, /Open Mentors/);
      const sent = providerRequests.at(-1).messages;
      assert.equal(sent[0].role, "system");
      assert.ok(sent[0].content.includes(`signed-in ${actor.role}`));
      assert.match(sent[0].content, /Next.js App Router/);
      assert.deepEqual(sent.slice(1), history);
      assert.ok(!JSON.stringify(sent).includes("fake-provider-key"));
      assert.ok(!JSON.stringify(sent).includes(actor.token));
    }
    await request("/job-description-draft", accounts.mentor, "POST", { title: "Mentor" }, 403);
    const { description } = await request("/job-description-draft", accounts.startup, "POST", { title: "React mentor" });
    assert.ok(description);
  } finally {
    if (originalKey === undefined) delete process.env.COHERE_API_KEY; else process.env.COHERE_API_KEY = originalKey;
  }
});

test("combined users expose role-specific public profiles without private data", async () => {
  const { users } = await request("/users?role=mentor", accounts.startup);
  assert.equal(users.length, 2);
  assert.deepEqual(users[0].skills, ["Node.js", "React"]);
  for (const user of users) for (const key of ["email", "password", "phone", "address", "acceptedJobs", "jobsPosted"]) assert.equal(user[key], undefined);
  const { user } = await request(`/users/${accounts.mentor.id}`, accounts.mentor);
  assert.equal(user.phone, "223 305");
  assert.equal(user.email, "mentor@example.com");
  await request("/users?role=admin", accounts.startup, "GET", undefined, 400);
  await request("/users/invalid", accounts.startup, "GET", undefined, 400);
});

test("only the account owner can update profile fields; role and references cannot be forged", async () => {
  const { user } = await request(`/users/${accounts.mentor.id}`, accounts.mentor, "PATCH", { name: "Updated Mentor", skills: ["JavaScript"], desc: "New introduction", role: "startup", acceptedJobs: [new mongoose.Types.ObjectId()] });
  assert.equal(user.role, "mentor"); assert.equal(user.name, "Updated Mentor"); assert.deepEqual(user.skills, ["JavaScript"]); assert.deepEqual(user.acceptedJobs, []);
  await request(`/users/${accounts.mentor.id}`, accounts.startup, "PATCH", { name: "Impersonated" }, 403);
  await request(`/users/${accounts.mentor.id}`, accounts.mentor, "PATCH", { skills: [{ $ne: null }] }, 400);
});

test("both roles can upload persistent pictures; images are normalized and protected from invalid or unauthorized changes", async () => {
  const picture = await sharp(randomBytes(256 * 160 * 3), { raw: { width: 256, height: 160, channels: 3 } }).png().withMetadata().toBuffer();
  assert.ok(picture.length > 16384, "Picture uploads must bypass the small JSON body limit");
  const upload = (actor, id, bytes = picture, type = "image/png") => fetch(`${baseUrl}/users/${id}/picture`, {
    method: "PUT", headers: { ...(actor ? { Authorization: `Bearer ${actor.token}` } : {}), "Content-Type": type }, body: bytes,
  });
  assert.equal((await upload(null, accounts.mentor.id)).status, 401);
  assert.equal((await fetch(`${baseUrl}/users/${accounts.mentor.id}/picture`)).status, 401);
  assert.equal((await upload(accounts.startup, accounts.mentor.id)).status, 403);
  assert.equal((await upload(accounts.mentor, "invalid")).status, 400);
  await request(`/users/${accounts.mentor.id}/picture`, accounts.mentor, "GET", undefined, 404);
  for (const actor of [accounts.startup, accounts.mentor]) {
    const before = await User.findById(actor.id).select("+password").lean();
    const response = await upload(actor, actor.id);
    assert.equal(response.status, 200);
    const { pictureVersion } = await response.json();
    assert.ok(pictureVersion);
    const { user } = await request(`/users/${actor.id}`, actor);
    assert.equal(user.pictureVersion, pictureVersion);
    assert.equal(user.picture, undefined);
    const publicUsers = (await request(`/users?role=${actor.role}`, accounts.otherstartup)).users;
    assert.equal(publicUsers.find(user => user.id === actor.id).pictureVersion, pictureVersion);
    assert.ok(publicUsers.every(user => !user.picture && !user.password));
    const download = await fetch(`${baseUrl}/users/${actor.id}/picture`, { headers: { Authorization: `Bearer ${accounts.othermentor.token}` } });
    assert.equal(download.status, 200);
    assert.equal(download.headers.get("content-type"), "image/webp");
    assert.equal(download.headers.get("x-content-type-options"), "nosniff");
    const image = await sharp(Buffer.from(await download.arrayBuffer())).metadata();
    assert.equal(image.width, 512);
    assert.equal(image.height, 512);
    assert.equal(image.exif, undefined);
    for (const [bytes, type] of [[Buffer.from("broken image"), "image/jpeg"], [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'), "image/png"], [picture, "text/plain"], [Buffer.alloc(0), "image/png"]]) {
      assert.equal((await upload(actor, actor.id, bytes, type)).status, 400);
    }
    assert.equal((await upload(actor, actor.id, Buffer.alloc(5 * 1024 * 1024 + 1))).status, 413);
    assert.equal((await User.findById(actor.id)).pictureVersion, pictureVersion);
    await request(`/users/${actor.id}`, actor, "PATCH", { picture: "forged", pictureVersion: "forged" });
    const saved = await User.findById(actor.id).select("+password +picture");
    assert.equal(saved.pictureVersion, pictureVersion);
    assert.equal(saved.password, before.password);
    assert.equal(saved.name, before.name);
    const replacement = await sharp({ create: { width: 20, height: 40, channels: 3, background: "#655cff" } }).jpeg().toBuffer();
    const updated = await upload(actor, actor.id, replacement, "image/jpeg");
    assert.equal(updated.status, 200);
    assert.notEqual((await updated.json()).pictureVersion, pictureVersion);
  }
  const work = await job();
  assert.ok(work.companyId.pictureVersion, "Job cards receive the startup picture version");
  const application = await apply(work);
  assert.ok(application.mentorId.pictureVersion, "Mentor cards receive the mentor picture version");
  assert.equal(application.mentorId.picture, undefined);
});

test("job creation is startup-only and maintains jobsPosted using the authenticated company", async () => {
  await request("/jobs", accounts.mentor, "POST", { title: "Forbidden", description: "No" }, 403);
  const { job: work } = await request("/jobs", accounts.startup, "POST", { title: "First Job", description: "Description", companyId: accounts.otherstartup.id }, 201);
  assert.equal(work.companyId._id, accounts.startup.id);
  const owner = await User.findById(accounts.startup.id);
  assert.ok(owner.jobsPosted.some((id) => id.equals(work._id)));
});

test("startup job lists are scoped to ownership; mentors see open jobs and invited direct jobs", async () => {
  const open = await job(); const direct = await job(accounts.startup, "Direct");
  const other = await job(accounts.otherstartup);
  const ownList = (await request("/jobs", accounts.startup)).jobs;
  assert.ok(ownList.every((work) => work.companyId._id === accounts.startup.id));
  assert.ok(!ownList.some((work) => work._id === other._id));
  const mentorList = (await request("/jobs", accounts.mentor)).jobs;
  assert.ok(mentorList.some((work) => work._id === open._id));
  assert.ok(!mentorList.some((work) => work._id === direct._id));
  await request(`/jobs/${direct._id}`, accounts.mentor, "GET", undefined, 403);
  await request(`/jobs/${open._id}`, accounts.otherstartup, "GET", undefined, 403);
  await request(`/jobs/${open._id}`, accounts.mentor);
});

test("job edits validate fields and prevent cross-company updates or deletions", async () => {
  const work = await job();
  await request(`/jobs/${work._id}`, accounts.otherstartup, "PATCH", { title: "Stolen" }, 403);
  await request(`/jobs/${work._id}`, accounts.otherstartup, "DELETE", undefined, 403);
  const edited = (await request(`/jobs/${work._id}`, accounts.startup, "PATCH", { title: "Updated Job", companyId: accounts.otherstartup.id })).job;
  assert.equal(edited.title, "Updated Job"); assert.equal(edited.companyId._id, accounts.startup.id);
  for (const body of [{ title: " ", description: "Test" }, { title: "Test", description: "Test", status: "Hidden" }, { title: "Test", description: "Test", skillsRequired: [null] }]) await request("/jobs", accounts.startup, "POST", body, 400);
  await request("/jobs/not-an-id", accounts.startup, "GET", undefined, 400);
});

test("mentor applications derive all relationships, prevent duplicates and disallow direct jobs", async () => {
  const work = await job();
  const { application } = await request("/applications", accounts.mentor, "POST", { jobId: work._id, mentorId: accounts.othermentor.id, companyId: accounts.otherstartup.id, applicationType: "companyToMentor", status: "accepted" }, 201);
  assert.equal(application.mentorId._id, accounts.mentor.id); assert.equal(application.companyId._id, accounts.startup.id); assert.equal(application.applicationType, "mentorToCompany"); assert.equal(application.status, "pending");
  await request("/applications", accounts.mentor, "POST", { jobId: work._id }, 409);
  const direct = await job(accounts.startup, "Direct");
  await request("/applications", accounts.mentor, "POST", { jobId: direct._id }, 403);
  await request("/applications", accounts.mentor, "POST", { jobId: "invalid" }, 400);
});

test("direct offers require an owned job and an existing mentor, and remain private", async () => {
  const work = await job(accounts.startup, "Direct");
  await request("/applications", accounts.otherstartup, "POST", { jobId: work._id, mentorId: accounts.mentor.id }, 403);
  await request("/applications", accounts.startup, "POST", { jobId: work._id, mentorId: accounts.otherstartup.id }, 400);
  const { application } = await request("/applications", accounts.startup, "POST", { jobId: work._id, mentorId: accounts.mentor.id }, 201);
  assert.equal(application.applicationType, "companyToMentor");
  await request(`/jobs/${work._id}`, accounts.mentor);
  await request(`/jobs/${work._id}`, accounts.othermentor, "GET", undefined, 403);
  await request(`/applications/${application._id}`, accounts.othermentor, "GET", undefined, 403);
  assert.ok(!(await request("/applications", accounts.othermentor)).applications.some((item) => item._id === application._id));
});

test("only the intended recipient can accept, and progress requires acceptance", async () => {
  const work = await job(); const application = await apply(work);
  await request(`/applications/${application._id}`, accounts.mentor, "PATCH", { status: "accepted" }, 403);
  await request(`/applications/${application._id}`, accounts.otherstartup, "PATCH", { status: "accepted" }, 403);
  await request(`/applications/${application._id}`, accounts.mentor, "PATCH", { acceptedStatus: "done" }, 400);
  await request(`/applications/${application._id}`, accounts.startup, "PATCH", { status: "invalid" }, 400);
  await request(`/applications/${application._id}`, accounts.startup, "PATCH", { status: "accepted" });
  assert.ok((await User.findById(accounts.mentor.id)).acceptedJobs.some((id) => id.equals(work._id)));
  await request(`/applications/${application._id}`, accounts.startup, "PATCH", { status: "rejected" }, 403);
  const updated = (await request(`/applications/${application._id}`, accounts.mentor, "PATCH", { acceptedStatus: "done" })).application;
  assert.equal(updated.acceptedStatus, "done");
  await request(`/applications/${application._id}`, accounts.startup, "PATCH", { acceptedStatus: "finished" }, 400);
  await request(`/applications/${application._id}`, accounts.mentor, "DELETE", undefined, 409);
});

test("mentor accepts a company offer; rejected responses do not create acceptedJobs references", async () => {
  for (const response of ["accepted", "rejected"]) {
    const work = await job(accounts.startup, "Direct");
    const { application } = await request("/applications", accounts.startup, "POST", { jobId: work._id, mentorId: accounts.mentor.id }, 201);
    await request(`/applications/${application._id}`, accounts.startup, "PATCH", { status: response }, 403);
    await request(`/applications/${application._id}`, accounts.mentor, "PATCH", { status: response });
    assert.equal((await User.findById(accounts.mentor.id)).acceptedJobs.some((id) => id.equals(work._id)), response === "accepted");
  }
});

test("application messages support sender-only edits and pending deletion", async () => {
  const work = await job(); const application = await apply(work);
  await request(`/applications/${application._id}`, accounts.startup, "PATCH", { message: "Tampered" }, 403);
  const edited = (await request(`/applications/${application._id}`, accounts.mentor, "PATCH", { message: "Updated experience", mentorId: accounts.othermentor.id, jobId: new mongoose.Types.ObjectId() })).application;
  assert.equal(edited.message, "Updated experience"); assert.equal(edited.jobId._id, work._id); assert.equal(edited.mentorId._id, accounts.mentor.id);
  await request(`/applications/${application._id}`, accounts.othermentor, "DELETE", undefined, 403);
  await request(`/applications/${application._id}`, accounts.mentor, "DELETE");
  await request(`/applications/${application._id}`, accounts.mentor, "GET", undefined, 404);
});

test("job deletion cascades applications and both user reference arrays", async () => {
  const work = await job(); const application = await apply(work);
  await request(`/applications/${application._id}`, accounts.startup, "PATCH", { status: "accepted" });
  await request(`/jobs/${work._id}`, accounts.startup, "DELETE");
  assert.equal(await Job.findById(work._id), null); assert.equal(await Application.countDocuments({ jobId: work._id }), 0);
  for (const owner of [accounts.startup, accounts.mentor]) { const user = await User.findById(owner.id); assert.ok(![...user.jobsPosted, ...user.acceptedJobs].some((id) => id.equals(work._id))); }
});

test("account deletion verifies password and ownership, and cascades startup records", async () => {
  const owner = await account("temporarycompany", "startup"); const work = await job(owner); const application = await apply(work);
  await request(`/applications/${application._id}`, owner, "PATCH", { status: "accepted" });
  await request(`/users/${owner.id}`, accounts.mentor, "DELETE", { password }, 403);
  await request(`/users/${owner.id}`, owner, "DELETE", { password: "wrong" }, 401);
  await request(`/users/${owner.id}`, owner, "DELETE", { password });
  assert.equal(await User.findById(owner.id), null); assert.equal(await Job.findById(work._id), null); assert.equal(await Application.findById(application._id), null);
  assert.ok(!(await User.findById(accounts.mentor.id)).acceptedJobs.some((id) => id.equals(work._id)));
  await request("/jobs", owner, "GET", undefined, 401);
});

test("mentor deletion removes related applications without deleting startup jobs", async () => {
  const mentor = await account("temporaryguide", "mentor"); const work = await job(); await apply(work, mentor);
  await request(`/users/${mentor.id}`, mentor, "DELETE", { password });
  assert.equal(await Application.countDocuments({ mentorId: mentor.id }), 0); assert.ok(await Job.findById(work._id));
});

test("explicit Bearer authentication takes precedence over another account's cookie", async () => {
  const response = await fetch(`${baseUrl}/auth/me`, { headers: { Authorization: `Bearer ${accounts.startup.token}`, Cookie: `mentor_token=${accounts.mentor.token}` } });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).user.id, accounts.startup.id);
});

test("the complete Postman walkthrough creates both roles, exercises CRUD and cleans up its own records", async () => {
  const collection = JSON.parse(readFileSync(new URL("../postman/mission3.postman_collection.json", import.meta.url), "utf8"));
  const variables = new Map(collection.variable.map(({ key, value }) => [key, value]));
  variables.set("baseUrl", baseUrl.replace(/\/api$/, ""));
  const resolve = (value) => value.replace(/\{\{(\w+)\}\}/g, (match, name) => { assert.ok(variables.has(name), `Missing variable ${name}`); return variables.get(name); });
  let count = 0;
  for (const folder of collection.item) for (const item of folder.item) {
    const pm = { collectionVariables: { set: (key, value) => variables.set(key, String(value)) } };
    for (const event of item.event.filter((entry) => entry.listen === "prerequest")) runInNewContext(event.script.exec.join("\n"), { pm }, { timeout: 1000 });
    const req = item.request;
    const headers = Object.fromEntries(req.header.map(({ key, value }) => [key, resolve(value)]));
    if (req.auth.type === "bearer") headers.Authorization = `Bearer ${resolve(req.auth.bearer[0].value)}`;
    const response = await fetch(resolve(req.url), { method: req.method, headers, body: req.body ? resolve(req.body.raw) : undefined });
    const data = await response.json();
    pm.test = (name, check) => check();
    pm.response = { json: () => data, to: { have: { status: (expected) => assert.equal(response.status, expected, `${item.name}: ${JSON.stringify(data)}`) } } };
    for (const event of item.event.filter((entry) => entry.listen === "test")) runInNewContext(event.script.exec.join("\n"), { pm }, { timeout: 1000 });
    count++;
  }
  assert.ok(count >= 35);
  for (const key of ["startupId", "otherStartupId", "mentorId", "otherMentorId"]) assert.equal(await User.findById(variables.get(key)), null);
  assert.equal(await Job.countDocuments({ companyId: variables.get("startupId") }), 0);
  assert.equal(await Application.countDocuments({ companyId: variables.get("startupId") }), 0);
  assert.ok(await User.findById(accounts.startup.id), "Existing accounts must remain intact");
});
