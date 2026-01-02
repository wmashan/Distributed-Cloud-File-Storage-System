import express from "express";
import { authenticateUser, optionalAuth } from "../middlewares/auth.middleware.js";
import {
  uploadFile,
  getFile,
  deleteFile,
  getUserFiles,
} from "../controllers/file.controller.js";

const fileRouter = express.Router();

/**
 * GET /api/file/user/files
 * Get all files for authenticated user
 */
fileRouter.get("/user/files", authenticateUser, getUserFiles);

/**
 * POST /api/file
 * Upload file metadata (requires authentication)
 */
fileRouter.post("/", authenticateUser, uploadFile);

/**
 * DELETE /api/file/:file_id
 * Delete file (owner only, requires authentication)
 */
fileRouter.delete("/:file_id", authenticateUser, deleteFile);

/**
 * GET /api/file/:file_id
 * Get file metadata (owner or shared)
 */
fileRouter.get("/:file_id", optionalAuth, getFile);

export default fileRouter;
