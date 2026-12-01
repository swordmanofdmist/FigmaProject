import User from "../models/User.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import { buildJobHistory } from "./jobHistory.js";

export async function seedJobHistory({ dryRun = false } = {}) {
  const { jobs, applications } = buildJobHistory();
  // This command must never create accounts, even if the original demo is absent.
  for (const [role, ids] of [
    ["startup", [...new Set(jobs.map(job => job.companyId))]],
    ["mentor", [...new Set(applications.map(application => application.mentorId))]],
  ]) {
    if (await User.countDocuments({ _id: { $in: ids }, role }) !== ids.length) {
      throw new Error(`Missing existing demo ${role} accounts. No history records were written.`);
    }
  }
  for (const [Model, records] of [[Job, jobs], [Application, applications]]) {
    for (const record of records) await new Model(record).validate();
  }
  const created = { jobs: 0, applications: 0 };
  for (const [name, Model, records] of [["jobs", Job, jobs], ["applications", Application, applications]]) {
    for (const record of records) {
      const query = name === "applications"
        ? { $or: [{ _id: record._id }, { jobId: record.jobId, mentorId: record.mentorId }] }
        : { _id: record._id };
      if (await Model.exists(query)) continue;
      if (!dryRun) await Model.create(record);
      created[name]++;
    }
  }
  if (!dryRun) {
    // Repair references using saved states, preserving any subsequent UI edits.
    const savedJobs = await Job.find({ _id: { $in: jobs.map(job => job._id) } });
    for (const job of savedJobs) {
      await User.updateOne({ _id: job.companyId }, { $addToSet: { jobsPosted: job._id } }, { timestamps: false });
    }
    const accepted = await Application.find({ jobId: { $in: savedJobs.map(job => job._id) }, status: "accepted" });
    for (const application of accepted) {
      await User.updateOne({ _id: application.mentorId }, { $addToSet: { acceptedJobs: application.jobId } }, { timestamps: false });
    }
  }
  return { dryRun, created, dataset: { jobs: jobs.length, applications: applications.length } };
}
