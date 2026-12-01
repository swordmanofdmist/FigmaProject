import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
const validId = id => mongoose.isObjectIdOrHexString(id);
const participant = (user, app) => String(app.companyId) === user.id || String(app.mentorId) === user.id;
const applicationQuery = user => ({
  [user.role === "startup" ? "companyId" : "mentorId"]: user._id
});
const profileFields = "name username role skills desc pictureVersion";
const populateApplication = record => record.populate([{
  path: "jobId"
}, {
  path: "mentorId",
  select: profileFields
}, {
  path: "companyId",
  select: profileFields
}]);
export function publicProfile(user) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    pictureVersion: user.pictureVersion,
    skills: user.skills,
    desc: user.desc
  };
}
export async function listUsers(req, res) {
  const role = req.query.role;
  if (role && !["startup", "mentor"].includes(role)) return res.status(400).json({ message: "Choose startup or mentor." });
  const users = await User.find(role ? {
    role
  } : {}).select(profileFields).sort({
    name: 1,
    username: 1
  });
  res.json({
    users: users.map(publicProfile)
  });
}
export async function getUser(req, res) {
  const user = req.profile;
  res.json({
    user: user.id === req.user.id ? {
      ...publicProfile(user),
      email: user.email,
      phone: user.phone,
      representative: user.representative,
      address: user.address,
      acceptedJobs: user.acceptedJobs,
      jobsPosted: user.jobsPosted
    } : publicProfile(user)
  });
}
export async function updateUser(req, res) {
  if (req.profile.id !== req.user.id) return res.status(403).json({ message: "You can only edit your own profile." });
  const fields = req.user.role === "mentor" ? ["name", "phone", "skills", "desc"] : ["name", "phone", "representative", "address"];
  for (const key of fields) if (Object.hasOwn(req.body ?? {}, key)) {
    if (key === "skills" ? !Array.isArray(req.body[key]) || req.body[key].some(v => typeof v !== "string") : typeof req.body[key] !== "string") return res.status(400).json({ message: "Enter valid profile details." });
    req.user[key] = req.body[key];
  }
  await req.user.save();
  req.profile = req.user;
  return getUser(req, res);
}
async function removeJobs(ids) {
  await Application.deleteMany({
    jobId: {
      $in: ids
    }
  });
  await User.updateMany({}, {
    $pull: {
      jobsPosted: {
        $in: ids
      },
      acceptedJobs: {
        $in: ids
      }
    }
  });
  await Job.deleteMany({
    _id: {
      $in: ids
    }
  });
}
export async function deleteUser(req, res) {
  if (req.profile.id !== req.user.id) return res.status(403).json({ message: "You can only delete your own account." });
  if (typeof req.body?.password !== "string") return res.status(400).json({ message: "Enter your password to delete your account." });
  const user = await User.findById(req.user.id).select("+password");
  if (!(await bcrypt.compare(req.body.password, user.password))) return res.status(401).json({ message: "Incorrect password." });
  await removeJobs((await Job.find({
    companyId: user._id
  }).select("_id")).map(job => job._id));
  await Application.deleteMany(applicationQuery(user));
  await user.deleteOne();
  res.clearCookie("mentor_token", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/"
  });
  res.json({ message: "Your account and its related records were deleted." });
}
export async function listJobs(req, res) {
  let query;
  if (req.user.role === "startup") query = {
    companyId: req.user._id
  };
  else {
    const applications = await Application.find({
      mentorId: req.user._id
    }).select("jobId");
    query = {
      $or: [{
        status: "Open"
      }, {
        _id: {
          $in: applications.map(app => app.jobId)
        }
      }]
    };
  }
  res.json({
    jobs: await Job.find(query).populate("companyId", profileFields).sort({
      createdAt: -1
    })
  });
}
export async function getJob(req, res) {
  const job = req.job;
  const owns = String(job.companyId) === req.user.id;
  const invited = req.user.role === "mentor" && (await Application.exists({
    jobId: job._id,
    mentorId: req.user._id
  }));
  if (!owns && !(req.user.role === "mentor" && (job.status === "Open" || invited))) return res.status(403).json({ message: "This job is private." });
  res.json({
    job: await job.populate("companyId", profileFields)
  });
}
function jobInput(body, partial = false) {
  const result = {};
  for (const key of ["title", "description", "status", "skillsRequired"]) {
    if (partial && !Object.hasOwn(body, key)) continue;
    const value = body[key] ?? (key === "skillsRequired" ? [] : key === "status" ? "Open" : undefined);
    const valid = key === "skillsRequired" ? Array.isArray(value) && value.every(skill => typeof skill === "string") : typeof value === "string";
    if (!valid) return null;
    result[key] = value;
  }
  return result;
}
export async function createJob(req, res) {
  const fields = jobInput(req.body ?? {});
  if (!fields) return res.status(400).json({ message: "Title, description and valid job details are required." });
  const job = await Job.create({
    ...fields,
    companyId: req.user._id
  });
  await User.updateOne({
    _id: req.user._id
  }, {
    $addToSet: {
      jobsPosted: job._id
    }
  });
  res.status(201).json({
    job: await job.populate("companyId", profileFields)
  });
}
export async function updateJob(req, res) {
  const job = req.job;
  if (String(job.companyId) !== req.user.id) return res.status(403).json({ message: "You can only edit your own jobs." });
  const fields = jobInput(req.body ?? {}, true);
  if (!fields) return res.status(400).json({ message: "Enter valid job details." });
  Object.assign(job, fields);
  await job.save();
  res.json({
    job: await job.populate("companyId", profileFields)
  });
}
export async function deleteJob(req, res) {
  const job = req.job;
  if (String(job.companyId) !== req.user.id) return res.status(403).json({ message: "You can only delete your own jobs." });
  await removeJobs([job._id]);
  res.json({ message: "Job and related applications deleted." });
}
export async function listApplications(req, res) {
  res.json({
    applications: await populateApplication(Application.find(applicationQuery(req.user)).sort({
      createdAt: -1
    }))
  });
}
export async function getApplication(req, res) {
  const application = req.application;
  if (!participant(req.user, application)) return res.status(403).json({ message: "This application is private." });
  res.json({
    application: await populateApplication(application)
  });
}
export async function createApplication(req, res) {
  const {
    jobId,
    mentorId,
    message = ""
  } = req.body ?? {};
  if (!validId(jobId) || typeof message !== "string") return res.status(400).json({ message: "A valid job ID and message are required." });
  const job = await Job.findById(jobId);
  if (!job) return res.status(404).json({ message: "Job not found." });
  const isStartup = req.user.role === "startup";
  if (isStartup && String(job.companyId) !== req.user.id) return res.status(403).json({ message: "You can only offer your own jobs." });
  if (!isStartup && job.status !== "Open") return res.status(403).json({ message: "Mentors can only apply to open jobs." });
  let mentor = req.user;
  if (isStartup) mentor = validId(mentorId) ? await User.findOne({
    _id: mentorId,
    role: "mentor"
  }) : null;
  if (!mentor) return res.status(400).json({ message: "Select a registered mentor." });
  const application = await Application.create({
    jobId: job._id,
    companyId: job.companyId,
    mentorId: mentor._id,
    message,
    applicationType: isStartup ? "companyToMentor" : "mentorToCompany"
  });
  res.status(201).json({
    application: await populateApplication(application)
  });
}
export async function updateApplication(req, res) {
  const current = req.application;
  if (!participant(req.user, current)) return res.status(403).json({ message: "This application is private." });
  const body = req.body ?? {};
  const isRecipient = current.applicationType === "mentorToCompany" ? req.user.role === "startup" : req.user.role === "mentor";
  const updates = {};
  if (Object.hasOwn(body, "message")) {
    if (current.status !== "pending" || isRecipient) return res.status(403).json({ message: "Only the sender can edit a pending message." });
    if (typeof body.message !== "string") return res.status(400).json({ message: "Enter a valid message." });
    updates.message = body.message;
  }
  if (Object.hasOwn(body, "status")) {
    if (!isRecipient || current.status !== "pending") return res.status(403).json({ message: "Only the recipient can respond to a pending application or offer." });
    if (!["accepted", "rejected"].includes(body.status)) return res.status(400).json({ message: "Choose accepted or rejected." });
    updates.status = body.status;
  }
  if (Object.hasOwn(body, "acceptedStatus")) {
    if (current.status !== "accepted") return res.status(400).json({ message: "Accept the application before updating work progress." });
    if (!["done", "rejected", "in progress"].includes(body.acceptedStatus)) return res.status(400).json({ message: "Choose done, rejected or in progress." });
    updates.acceptedStatus = body.acceptedStatus;
  }
  if (!Object.keys(updates).length) return res.status(400).json({ message: "Provide a message, response or work status." });
  // Match the previous status as well, so simultaneous responses cannot overwrite each other.
  const application = await Application.findOneAndUpdate({
    _id: current._id,
    status: current.status
  }, {
    $set: updates
  }, {
    new: true,
    runValidators: true
  });
  if (!application) return res.status(409).json({ message: "This application changed. Refresh and try again." });
  if (application.status === "accepted") await User.updateOne({
    _id: application.mentorId
  }, {
    $addToSet: {
      acceptedJobs: application.jobId
    }
  });
  res.json({
    application: await populateApplication(application)
  });
}
export async function deleteApplication(req, res) {
  const application = req.application;
  if (!participant(req.user, application)) return res.status(403).json({ message: "This application is private." });
  if (application.status === "accepted") return res.status(409).json({ message: "Accepted work must be tracked with its work status." });
  const removed = await Application.findOneAndDelete({
    _id: application._id,
    status: application.status
  });
  if (!removed) return res.status(409).json({ message: "This application changed. Refresh and try again." });
  res.json({ message: "Application removed." });
}
