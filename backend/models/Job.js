import mongoose from "mongoose";

const jobSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  skillsRequired: { type: [{ type: String, trim: true, maxlength: 80 }], default: [], validate: (value) => value.length <= 30 },
  status: { type: String, required: true, enum: ["Direct", "Open"], default: "Open" },
}, { timestamps: true });

export default mongoose.model("Job", jobSchema);
