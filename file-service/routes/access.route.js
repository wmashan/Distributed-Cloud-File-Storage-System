import express from "express";
import { authenticateUser, adminOnly } from "../middlewares/auth.middleware.js";
import {
  getAccessLogs,
  getAccessStats,
  deleteAccessLogs,
} from "../controllers/access.controller.js";

const accessRouter = express.Router();

/**
 * GET /api/access-logs
 * Get access logs (admin only)
 */
accessRouter.get("/", authenticateUser, adminOnly, getAccessLogs);

/**
 * GET /api/access-logs/stats
 * Get access statistics (admin only)
 */
accessRouter.get("/stats", authenticateUser, adminOnly, getAccessStats);

/**
 * DELETE /api/access-logs
 * Delete old access logs (admin only)
 */
accessRouter.delete("/", authenticateUser, adminOnly, deleteAccessLogs);

export default accessRouter;
