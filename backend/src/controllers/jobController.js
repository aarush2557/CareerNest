import Application from "../models/Application.js";
import Job from "../models/Job.js";

const employmentTypes = ["Full-time", "Part-time", "Contract", "Internship", "Freelance"];

export async function listJobs(req, res, next) {
  try {
    const { keyword, location, employmentType, workMode, page = 1, limit = 12 } = req.query;
    const query = { status: "open" };
    if (keyword?.trim()) {
      const term = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = ["title", "companyName", "description", "skills"].map((field) => ({ [field]: { $regex: term, $options: "i" } }));
    }
    if (location?.trim()) query.location = { $regex: location.trim(), $options: "i" };
    if (employmentType && employmentTypes.includes(employmentType)) query.employmentType = employmentType;
    if (workMode && ["Remote", "Hybrid", "On-site"].includes(workMode)) query.workMode = workMode;
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 12));
    const [jobs, total] = await Promise.all([
      Job.find(query).sort({ createdAt: -1 }).skip((currentPage - 1) * pageSize).limit(pageSize).populate("recruiter", "name profile.companyName"),
      Job.countDocuments(query),
    ]);
    res.json({ jobs, pagination: { page: currentPage, limit: pageSize, total, pages: Math.ceil(total / pageSize) } });
  } catch (error) { next(error); }
}

export async function getJob(req, res, next) {
  try {
    const job = await Job.findOne({ _id: req.params.id, status: "open" }).populate("recruiter", "name email profile");
    if (!job) return res.status(404).json({ message: "Open job not found" });
    res.json({ job });
  } catch (error) { next(error); }
}

export async function listMyJobs(req, res, next) {
  try {
    const filter = req.user.role === "admin" ? {} : { recruiter: req.user._id };
    const jobs = await Job.find(filter).sort({ createdAt: -1 }).lean();
    const counts = await Application.aggregate([
      { $match: { job: { $in: jobs.map((job) => job._id) } } },
      { $group: { _id: "$job", count: { $sum: 1 } } },
    ]);
    const countByJob = new Map(counts.map(({ _id, count }) => [_id.toString(), count]));
    res.json({ jobs: jobs.map((job) => ({ ...job, applicationCount: countByJob.get(job._id.toString()) || 0 })) });
  } catch (error) { next(error); }
}

export async function listJobApplications(req, res, next) {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (req.user.role !== "admin" && !job.recruiter.equals(req.user._id)) return res.status(403).json({ message: "You can only view applications for your own jobs" });
    const applications = await Application.find({ job: job._id })
      .populate("applicant", "name email profile")
      .populate("job", "title companyName location")
      .sort({ createdAt: -1 });
    res.json({ applications });
  } catch (error) { next(error); }
}

export async function createJob(req, res, next) {
  try {
    const { title, companyName, description, location, employmentType, workMode = "On-site", companyAbout = "", companyWebsite = "", eligibility = "", deadline } = req.body;
    for (const [key, value] of Object.entries({ title, companyName, description, location, employmentType })) {
      if (typeof value !== "string" || !value.trim()) return res.status(400).json({ message: `${key} is required` });
    }
    if (!employmentTypes.includes(employmentType)) return res.status(400).json({ message: "Choose a valid employment type" });
    if (!["Remote", "Hybrid", "On-site"].includes(workMode)) return res.status(400).json({ message: "Choose a valid work mode" });
    const salaryMin = req.body.salary?.min === "" || req.body.salary?.min == null ? undefined : Number(req.body.salary.min);
    const salaryMax = req.body.salary?.max === "" || req.body.salary?.max == null ? undefined : Number(req.body.salary.max);
    if ([salaryMin, salaryMax].some((v) => v !== undefined && (!Number.isFinite(v) || v < 0))) return res.status(400).json({ message: "Salary values must be non-negative numbers" });
    if (salaryMin !== undefined && salaryMax !== undefined && salaryMin > salaryMax) return res.status(400).json({ message: "Maximum salary must not be lower than minimum salary" });
    const skills = Array.isArray(req.body.skills) ? req.body.skills : String(req.body.skills || "").split(",");
    const job = await Job.create({
      title: title.trim(), companyName: companyName.trim(), company: companyName.trim(),
      companyAbout: String(companyAbout).trim(), companyWebsite: String(companyWebsite).trim(),
      description: description.trim(), location: location.trim(), employmentType, workMode,
      eligibility: String(eligibility).trim(), deadline: deadline || undefined,
      skills: skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 30),
      salary: { min: salaryMin, max: salaryMax, currency: "INR" }, recruiter: req.user._id,
    });
    res.status(201).json({ job });
  } catch (error) { next(error); }
}

export async function updateJob(req, res, next) {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (req.user.role !== "admin" && !job.recruiter.equals(req.user._id)) return res.status(403).json({ message: "Not your job post" });
    const allowed = ["title", "companyName", "companyAbout", "companyWebsite", "description", "location", "employmentType", "workMode", "skills", "eligibility", "deadline", "salary", "status"];
    for (const key of allowed) if (req.body[key] !== undefined) job[key] = req.body[key];
    if (job.status && !["open", "closed"].includes(job.status)) return res.status(400).json({ message: "Invalid job status" });
    await job.save();
    res.json({ job });
  } catch (error) { next(error); }
}

export async function deleteJob(req, res, next) {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (req.user.role !== "admin" && !job.recruiter.equals(req.user._id)) return res.status(403).json({ message: "Not your job post" });
    await Application.deleteMany({ job: job._id });
    await job.deleteOne();
    res.status(204).send();
  } catch (error) { next(error); }
}
