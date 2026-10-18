import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema({
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
  mentorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  applicationType: { type: String, required: true, enum: ["mentorToCompany", "companyToMentor"] },
  status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  acceptedStatus: { type: String, enum: ["done", "rejected", "in progress"], default: "in progress" },
  message: { type: String, trim: true, maxlength: 2000, default: "" },
}, { timestamps: true });

applicationSchema.index({ jobId: 1, mentorId: 1 }, { unique: true });
export default mongoose.model("Application", applicationSchema);
