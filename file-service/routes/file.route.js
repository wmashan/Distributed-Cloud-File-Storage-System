import express from "express";
import {
  authenticateUser,
  optionalAuth,
} from "../middlewares/auth.middleware.js";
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
 * @swagger
 * /api/file/user/files:
 *   get:
 *     summary: Get all files for the authenticated user
 *     tags: [Files]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of files
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   file_id:
 *                     type: string
 *                   filename:
 *                     type: string
 *                   size:
 *                     type: integer
 */
fileRouter.get("/user/files", authenticateUser, getUserFiles);

/**
 * @swagger
 * /api/file:
 *   post:
 *     summary: Upload a file
 *     tags: [Files]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: File uploaded successfully
 *       400:
 *         description: No file uploaded
 */
fileRouter.post("/", authenticateUser, uploadSingle, uploadFile);

/**
 * @swagger
 * /api/file/{file_id}:
 *   delete:
 *     summary: Delete a file
 *     tags: [Files]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: file_id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: File deleted successfully
 *       403:
 *         description: Unauthorized
 *       404:
 *         description: File not found
 */
fileRouter.delete("/:file_id", authenticateUser, deleteFile);

/**
 * @swagger
 * /api/file/{file_id}/download:
 *   get:
 *     summary: Download a file
 *     tags: [Files]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: file_id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: File stream
 *       404:
 *         description: File not found
 */
fileRouter.get("/:file_id/download", optionalAuth, downloadFile);

/**
 * @swagger
 * /api/file/{file_id}:
 *   get:
 *     summary: Get file metadata
 *     tags: [Files]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: file_id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: File metadata
 *       404:
 *         description: File not found
 */
fileRouter.get("/:file_id", optionalAuth, getFile);

export default fileRouter;
