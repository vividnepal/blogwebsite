import express from "express";
import { getDashboardStats } from "../controllers/dashboardController.js";
import { adminOnly, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/stats", protect, adminOnly, getDashboardStats);

export default router;