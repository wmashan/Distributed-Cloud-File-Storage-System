import express from "express";
import { optionalAuth } from "../middlewares/auth.middleware.js";
import {
  generateShareUrl,
  disableSharing,
  getSharedFile,
} from "../controllers/share.controller.js";

const shareRouter = express.Router();

/**
 * POST /api/share/:file_id
 * Generate share URL (owner only, requires authentication)
 */
shareRouter.post("/:file_id", optionalAuth, generateShareUrl);

/**
 * DELETE /api/share/:file_id
 * Disable sharing for file (owner only, requires authentication)
 */
shareRouter.delete("/:file_id", optionalAuth, disableSharing);

/**
 * GET /api/share/:share_url
 * Access shared file (public, no authentication required)
 */
shareRouter.get("/:share_url", getSharedFile);

export default shareRouter;
