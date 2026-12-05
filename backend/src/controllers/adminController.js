import User from "../models/User.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";

export async function overview(req, res, next) {
  try {
    const [users, jobs, applications, openJobs, pendingApplications] = await Promise.all([
      User.countDocuments(), Job.countDocuments(), Application.countDocuments(),
      Job.countDocuments({ status: "open" }), Application.countDocuments({ status: "submitted" }),
    ]);
    res.json({ stats: { users, jobs, applications, openJobs, pendingApplications } });
  } catch (error) { next(error); }
}
export async function listUsers(req, res, next) {
  try {
    const users = await User.find().select("name email role active createdAt profile").sort({ createdAt: -1 }).limit(200);
    res.json({ users });
  } catch (error) { next(error); }
}
export async function setUserActive(req, res, next) {
  try {
    if (String(req.params.id) === String(req.user._id)) return res.status(400).json({ message: "You cannot deactivate your own account" });
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { active: Boolean(req.body.active) } }, { new: true }).select("name email role active");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ user });
  } catch (error) { next(error); }
}
