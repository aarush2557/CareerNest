import mongoose from "mongoose";
const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  message: { type: String, required: true, maxlength: 500 },
  type: { type: String, enum: ["application_status", "system"], default: "system" },
  relatedApplication: { type: mongoose.Schema.Types.ObjectId, ref: "Application" },
  readAt: { type: Date, default: null },
}, { timestamps: true });
export default mongoose.model("Notification", notificationSchema);
