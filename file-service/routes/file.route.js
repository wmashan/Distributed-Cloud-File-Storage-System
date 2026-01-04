import express from "express";
import { authenticateUser, optionalAuth } from "../middlewares/auth.middleware.js";
import { uploadSingle } from "../middlewares/upload.middleware.js";
import {
  uploadFile,
  getFile,
  deleteFile,
  getUserFiles,
  downloadFile,
} from "../controllers/file.controller.js";

const fileRouter = express.Router();

/**
 * GET /api/file/user/files
 * Get all files for authenticated user
 */
fileRouter.get("/user/files", authenticateUser, getUserFiles);

/**
 * POST /api/file
 * Upload file (requires authentication)
 */
fileRouter.post("/", authenticateUser, uploadSingle, uploadFile);

/**
 * DELETE /api/file/:file_id
 * Delete file (owner only, requires authentication)
 */
fileRouter.delete("/:file_id", authenticateUser, deleteFile);

/**
 * GET /api/file/:file_id/download
 * Download file with primary->backup fallback
 */
fileRouter.get("/:file_id/download", optionalAuth, downloadFile);

/**
 * GET /api/file/:file_id
 * Get file metadata (owner or shared)
 */
fileRouter.get("/:file_id", optionalAuth, getFile);

export default fileRouter;
