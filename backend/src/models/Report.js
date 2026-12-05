import mongoose from "mongoose";
const reportSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  reason: { type: String, required: true, maxlength: 1000, trim: true },
  status: { type: String, enum: ["open", "reviewed", "dismissed"], default: "open" },
}, { timestamps: true });
reportSchema.index({ job: 1, reporter: 1 }, { unique: true });
export default mongoose.model("Report", reportSchema);
