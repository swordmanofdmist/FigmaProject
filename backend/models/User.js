import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 254, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  username: { type: String, required: true, unique: true, trim: true, lowercase: true, minlength: 3, maxlength: 40, match: /^[a-z0-9_.-]+$/ },
  password: { type: String, required: true, select: false },
  role: { type: String, required: true, enum: ["startup", "mentor"] },
  name: { type: String, trim: true, maxlength: 120 },
  picture: { type: Buffer, select: false },
  pictureVersion: { type: String },
  representative: { type: String, trim: true, maxlength: 120 },
  address: { type: String, trim: true, maxlength: 300 },
  mentorEmail: { type: String, trim: true, lowercase: true, maxlength: 254 },
  phone: { type: String, trim: true, maxlength: 60 },
  skills: { type: [{ type: String, trim: true, maxlength: 80 }], default: [], validate: (value) => value.length <= 30 },
  desc: { type: String, trim: true, maxlength: 4000 },
  acceptedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: "Job" }],
  jobsPosted: [{ type: mongoose.Schema.Types.ObjectId, ref: "Job" }],
}, { timestamps: true });

export default mongoose.model("User", userSchema);
