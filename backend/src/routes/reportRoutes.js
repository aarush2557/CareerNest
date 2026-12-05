import { Router } from "express";
import { createReport, listReports, updateReport } from "../controllers/reportController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
const router = Router();
router.post("/jobs/:jobId", protect, authorize("applicant"), createReport);
router.get("/", protect, authorize("admin"), listReports);
router.patch("/:id", protect, authorize("admin"), updateReport);
export default router;
