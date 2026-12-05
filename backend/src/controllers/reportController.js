import Report from "../models/Report.js";
import Job from "../models/Job.js";
export async function createReport(req, res, next) {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job || job.status !== "open") return res.status(404).json({ message: "Job listing not found" });
    const reason = String(req.body.reason || "").trim();
    if (reason.length < 5) return res.status(400).json({ message: "Please provide a reason (at least 5 characters)" });
    const report = await Report.create({ job: job._id, reporter: req.user._id, reason });
    res.status(201).json({ report, message: "Listing reported for admin review" });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "You have already reported this listing" });
    next(error);
  }
}
export async function listReports(req, res, next) {
  try {
    const reports = await Report.find().populate("job", "title companyName status").populate("reporter", "name email").sort({ createdAt: -1 });
    res.json({ reports });
  } catch (error) { next(error); }
}
export async function updateReport(req, res, next) {
  try {
    if (!["reviewed", "dismissed"].includes(req.body.status)) return res.status(400).json({ message: "Invalid report status" });
    const report = await Report.findByIdAndUpdate(req.params.id, { $set: { status: req.body.status } }, { new: true })
      .populate("job", "title companyName status").populate("reporter", "name email");
    if (!report) return res.status(404).json({ message: "Report not found" });
    res.json({ report });
  } catch (error) { next(error); }
}
