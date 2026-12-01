import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import User from "../models/User.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import { demoUsers } from "../data/demo.js";
import { demoId } from "../data/seedDemo.js";
import { buildJobHistory } from "../data/jobHistory.js";
import { seedJobHistory } from "../data/seedJobHistory.js";

test("job history has valid relationships and dates, preserves accounts and edits, and is repeatable", async () => {
  const database = await MongoMemoryServer.create();
  try {
    await mongoose.connect(database.getUri());
    await Promise.all([User.init(), Job.init(), Application.init()]);
    await assert.rejects(seedJobHistory(), /Missing existing demo startup/);
    assert.equal(await User.countDocuments(), 0);
    assert.equal(await Job.countDocuments(), 0);

    // These fixtures exist only in this isolated, temporary test database.
    await User.create(demoUsers.map(({ key, ...profile }) => ({ ...profile, _id: demoId("user", key), password: "test-only" })));
    const profiles = () => User.find().select("-jobsPosted -acceptedJobs").sort({ _id: 1 }).lean();
    const originalProfiles = await profiles();
    const { jobs, applications } = buildJobHistory();
    const byId = new Map(jobs.map(job => [job._id, job]));
    const months = new Set();
    for (const job of jobs) {
      assert.ok(job.createdAt >= new Date("2026-01-01T00:00:00Z"));
      assert.ok(job.updatedAt < new Date("2026-12-01T00:00:00Z"));
      months.add(job.createdAt.getUTCMonth());
    }
    assert.equal(months.size, 11);
    assert.equal(new Set(applications.map(application => `${application.jobId}:${application.mentorId}`)).size, applications.length);
    for (const application of applications) {
      const job = byId.get(application.jobId);
      assert.equal(application.companyId, job.companyId);
      assert.ok(application.createdAt >= job.createdAt);
      assert.ok(application.updatedAt >= application.createdAt);
      assert.ok(application.updatedAt < new Date("2026-12-01T00:00:00Z"));
      if (job.status === "Direct") assert.equal(application.applicationType, "companyToMentor");
    }
    const preview = await seedJobHistory({ dryRun: true });
    assert.equal(preview.created.jobs, 261);
    assert.equal(await Job.countDocuments(), 0);
    assert.equal(await Application.countDocuments(), 0);
    assert.deepEqual(await profiles(), originalProfiles);
    const first = await seedJobHistory();
    assert.deepEqual(first.created, preview.created);
    assert.deepEqual(await profiles(), originalProfiles);
    const savedJob = await Job.findById(jobs[0]._id);
    assert.equal(savedJob.createdAt.toISOString(), jobs[0].createdAt.toISOString());
    for (const user of await User.find()) {
      const expected = user.role === "startup"
        ? jobs.filter(job => job.companyId === user.id).map(job => job._id)
        : applications.filter(application => application.mentorId === user.id && application.status === "accepted").map(application => application.jobId);
      assert.deepEqual((user.role === "startup" ? user.jobsPosted : user.acceptedJobs).map(String).sort(), [...new Set(expected)].sort());
    }
    await Job.updateOne({ _id: jobs[0]._id }, { title: "Preserve my edited job" });
    await Application.updateOne({ _id: applications[0]._id }, { message: "Preserve my message", acceptedStatus: "in progress" });
    assert.deepEqual((await seedJobHistory()).created, { jobs: 0, applications: 0 });
    assert.equal((await Job.findById(jobs[0]._id)).title, "Preserve my edited job");
    assert.equal((await Application.findById(applications[0]._id)).message, "Preserve my message");
    assert.equal((await Application.findById(applications[0]._id)).acceptedStatus, "in progress");
    assert.equal(await Job.countDocuments(), jobs.length);
    assert.equal(await Application.countDocuments(), applications.length);
    assert.deepEqual(await profiles(), originalProfiles);
  } finally {
    await mongoose.disconnect();
    await database.stop();
  }
});
