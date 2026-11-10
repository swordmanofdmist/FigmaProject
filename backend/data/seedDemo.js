import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import { demoUsers, demoJobs, demoApplications, demoPassword } from "./demo.js";

// Stable IDs let repeated runs fill missing records without resetting edited data.
export const demoId = (collection, key) => createHash("sha256").update(`mentor-token-demo-v1:${collection}:${key}`).digest("hex").slice(0, 24);

export async function seedDemo({ now = new Date() } = {}) {
  const daysAgo = days => new Date(now.getTime() - days * 86400000);
  const users = demoUsers.map(({ key, ...profile }) => ({ ...profile, _id: demoId("user", key), password: "pending", createdAt: daysAgo(60), updatedAt: daysAgo(1) }));
  const jobs = demoJobs.map(([key, company, title, status, skillsRequired, age, description]) => ({ _id: demoId("job", key), companyId: demoId("user", company), title, description, status, skillsRequired, createdAt: daysAgo(age), updatedAt: daysAgo(age) }));
  const applications = demoApplications.map(([job, mentor, applicationType, status, acceptedStatus, age, message]) => ({
    _id: demoId("application", `${job}:${mentor}`), jobId: demoId("job", job), mentorId: demoId("user", mentor),
    companyId: jobs.find(record => record._id === demoId("job", job)).companyId,
    applicationType, status, acceptedStatus, message, createdAt: daysAgo(age), updatedAt: daysAgo(Math.max(0, age - 2)),
  }));

  // Check fixture validation and account collisions before inserting anything.
  for (const [Model, records] of [[User, users], [Job, jobs], [Application, applications]]) {
    for (const record of records) await new Model(record).validate();
  }
  for (const user of users) {
    const collision = await User.exists({ _id: { $ne: user._id }, $or: [{ email: user.email }, { username: user.username }] });
    if (collision) throw new Error(`Demo account ${user.email} conflicts with an existing account. No seed records were written.`);
  }
  await Promise.all([User.init(), Job.init(), Application.init()]);

  const created = { users: 0, jobs: 0, applications: 0 };
  for (const [name, Model, records] of [["users", User, users], ["jobs", Job, jobs], ["applications", Application, applications]]) {
    for (const record of records) {
      // Also preserve an application made through the UI for a demo job/mentor pair.
      const query = name === "applications" ? { $or: [{ _id: record._id }, { jobId: record.jobId, mentorId: record.mentorId }] } : { _id: record._id };
      if (await Model.exists(query)) continue;
      if (name === "users") record.password = await bcrypt.hash(demoPassword, 12);
      await Model.create(record);
      created[name]++;
    }
  }

  // Use saved states, so rerunning after a response never reverts work progress.
  for (const job of await Job.find({ _id: { $in: jobs.map(record => record._id) } })) {
    await User.updateOne({ _id: job.companyId }, { $addToSet: { jobsPosted: job._id } });
  }
  for (const application of await Application.find({ jobId: { $in: jobs.map(record => record._id) }, status: "accepted" })) {
    await User.updateOne({ _id: application.mentorId }, { $addToSet: { acceptedJobs: application.jobId } });
  }
  return { created, totals: { users: users.length, jobs: jobs.length, applications: applications.length } };
}
