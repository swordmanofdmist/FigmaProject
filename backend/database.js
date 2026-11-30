import mongoose from "mongoose";
import User from "./models/User.js";
import Job from "./models/Job.js";
import Application from "./models/Application.js";

export async function connectDatabase() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("Set MONGODB_URI and JWT_SECRET (at least 32 characters) in backend/.env.");
  }

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([User.init(), Job.init(), Application.init()]);
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
