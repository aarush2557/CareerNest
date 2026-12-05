import { Router } from "express";
import { overview, listUsers, setUserActive } from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
const router = Router();
router.use(protect, authorize("admin"));
router.get("/overview", overview);
router.get("/users", listUsers);
router.patch("/users/:id/active", setUserActive);
export default router;
