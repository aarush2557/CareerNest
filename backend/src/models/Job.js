import mongoose from "mongoose";
const jobSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  companyName: { type: String, required: true, trim: true, maxlength: 160 },
  company: { type: String, trim: true },
  logoUrl: { type: String, trim: true },
  companyAbout: { type: String, trim: true, maxlength: 2000 },
  companyWebsite: { type: String, trim: true, maxlength: 240 },
  location: { type: String, required: true, trim: true, maxlength: 160 },
  employmentType: { type: String, enum: ["Full-time", "Part-time", "Internship", "Contract", "Freelance"], default: "Full-time" },
  workMode: { type: String, enum: ["Remote", "Hybrid", "On-site"], default: "On-site" },
  eligibility: { type: String, trim: true, maxlength: 1500, default: "" },
  deadline: { type: Date },
  skills: [{ type: String, trim: true }],
  salary: { min: { type: Number, min: 0 }, max: { type: Number, min: 0 }, currency: { type: String, default: "INR" } },
  salaryMin: Number, salaryMax: Number,
  description: { type: String, required: true, maxlength: 10000 },
  status: { type: String, enum: ["open", "closed"], default: "open", index: true },
  recruiter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
}, { timestamps: true });
jobSchema.index({ title: "text", companyName: "text", description: "text", skills: "text" });
export default mongoose.model("Job", jobSchema);
