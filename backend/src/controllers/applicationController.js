import Application from "../models/Application.js";
import Job from "../models/Job.js";
import Notification from "../models/Notification.js";
import uploadToCloudinary from "../utils/uploadToCloudinary.js";

export async function createApplication(req, res, next) {
  try {
    const job = await Job.findOne({ _id: req.body.jobId, status: "open" });
    if (!job) return res.status(404).json({ message: "Open job not found" });
    if (job.deadline && new Date(job.deadline) < new Date()) return res.status(400).json({ message: "The application deadline has passed" });
    let resume;
    if (req.file) {
      if (!process.env.CLOUDINARY_CLOUD_NAME) return res.status(503).json({ message: "Resume upload is unavailable until Cloudinary is configured. You can apply without a file." });
      const file = await uploadToCloudinary(req.file.buffer, "job-portal/resumes", "raw");
      resume = { url: file.secure_url, publicId: file.public_id, fileName: req.file.originalname };
    }
    const application = await Application.create({
      job: job._id, applicant: req.user._id,
      coverLetter: String(req.body.coverLetter || "").trim(), resume,
    });
    res.status(201).json({ application });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "You have already applied to this job" });
    next(error);
  }
}

export async function listApplications(req, res, next) {
  try {
    const query = req.user.role === "applicant"
      ? { applicant: req.user._id }
      : req.user.role === "recruiter"
        ? { job: { $in: await Job.find({ recruiter: req.user._id }).distinct("_id") } }
        : {};
    const applications = await Application.find(query)
      .populate("job", "title companyName location employmentType")
      .populate("applicant", "name email profile")
      .sort({ createdAt: -1 });
    res.json({ applications });
  } catch (error) { next(error); }
}

export async function updateApplicationStatus(req, res, next) {
  try {
    const allowed = ["reviewing", "shortlisted", "interview", "rejected", "hired"];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Choose a valid application status" });
    const application = await Application.findById(req.params.id).populate("job");
    if (!application) return res.status(404).json({ message: "Application not found" });
    if (req.user.role !== "admin" && !application.job.recruiter.equals(req.user._id)) return res.status(403).json({ message: "Not permitted" });
    application.status = req.body.status;
    if (req.body.recruiterNote !== undefined) application.recruiterNote = String(req.body.recruiterNote).slice(0, 2000);
    await application.save();
    await Notification.create({
      user: application.applicant,
      type: "application_status",
      relatedApplication: application._id,
      message: `Your application for ${application.job.title} at ${application.job.companyName} is now ${application.status}.`,
    });
    const populated = await Application.findById(application._id)
      .populate("job", "title companyName location")
      .populate("applicant", "name email profile");
    res.json({ application: populated });
  } catch (error) { next(error); }
}

export async function listNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
    res.json({ notifications, unreadCount: await Notification.countDocuments({ user: req.user._id, readAt: null }) });
  } catch (error) { next(error); }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { readAt: new Date() } },
      { new: true },
    );
    if (!notification) return res.status(404).json({ message: "Notification not found" });
    res.json({ notification });
  } catch (error) { next(error); }
}
