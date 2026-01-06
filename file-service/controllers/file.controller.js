import FilesPrimary, {
  FilesBackup,
  findFileById,
  findFileByHash,
  mirrorFileToBackup,
  deleteFileEverywhere,
  nextVersionForKey,
} from "../models/file.model.js";
import AccessLog from "../models/accessLog.model.js";
import {
  computeFileHash,
  buildRelativePath,
  finalizePrimaryWrite,
  copyToBackup,
  deleteEverywhere,
  resolveReadablePath,
} from "../services/storage.service.js";
import { enqueueBackup } from "../services/queue.service.js";
import { BACKUP_MODE } from "../configs/env.config.js";
import fsp from "fs/promises";
import fs from "fs";

/**
 * Upload file metadata
 */
export const uploadFile = async (req, res, next) => {
  try {
    const uploader_uid = req.user.uid;
    const uploaded = req.file;

    if (!uploaded) {
      return res.status(400).json({
        success: false,
        error: "File is required",
      });
    }

    const filename = uploaded.originalname;
    const { version_key, nextVersion } = await nextVersionForKey(
      uploader_uid,
      filename
    );

    const file_hash = await computeFileHash(uploaded.path);

    const existingFile = await findFileByHash(file_hash);
    if (existingFile) {
      await fsp.unlink(uploaded.path).catch(() => {});
      return res.status(409).json({
        success: false,
        error: "File with this hash already exists",
      });
    }

    const relativePath = buildRelativePath(
      uploader_uid,
      file_hash,
      nextVersion,
      filename
    );

    try {
      await finalizePrimaryWrite(uploaded.path, relativePath);
    } catch (moveErr) {
      await fsp.unlink(uploaded.path).catch(() => {});
      throw moveErr;
    }

    let backup_status = BACKUP_MODE === "async" ? "pending" : "completed";

    if (BACKUP_MODE === "sync") {
      try {
        await copyToBackup(relativePath);
      } catch (err) {
        backup_status = "failed";
        await deleteEverywhere(relativePath);
        return res.status(503).json({
          success: false,
          error: "Backup failed; upload rolled back",
        });
      }
    }

    const newFile = await FilesPrimary.create({
      uploader_uid,
      filename,
      version_key,
      version: nextVersion,
      file_hash,
      size: uploaded.size,
      storage_path: relativePath,
      backup_path: relativePath,
      backup_status,
    });

    await mirrorFileToBackup(newFile);

    if (BACKUP_MODE === "async") {
      // Use the new persistent queue
      await enqueueBackup({
        file_id: newFile.file_id,
        storage_path: newFile.storage_path,
      });
    }

    res.status(201).json({
      success: true,
      message: "File uploaded",
      file: {
        file_id: newFile.file_id,
        filename: newFile.filename,
        version: newFile.version,
        size: newFile.size,
        storage_path: newFile.storage_path,
        backup_status: newFile.backup_status,
        created_at: newFile.created_at,
        expires_at: newFile.expires_at,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get file metadata
 */
export const getFile = async (req, res, next) => {
  try {
    const { file_id } = req.params;
    const currentUser = req.user;

    const file = await findFileById(file_id);
    if (!file) {
      return res.status(404).json({
        success: false,
        error: "File not found",
      });
    }

    // Allow access if owner; otherwise require matching share_url token
    const isOwner = file.uploader_uid === currentUser?.uid;
    const providedShareUrl = req.query?.share_url;
    const hasValidShare =
      !isOwner && providedShareUrl && providedShareUrl === file.share_url;

    if (!isOwner && !hasValidShare) {
      return res.status(403).json({
        success: false,
        error: "Access denied",
      });
    }

    // Log access
    await AccessLog.create({
      file_id: file.file_id,
      accessed_by_uid: isOwner ? currentUser?.uid || "Owner" : "Guest",
      access_type: isOwner ? "preview" : "download",
    });

    res.status(200).json({
      success: true,
      file: {
        file_id: file.file_id,
        filename: file.filename,
        version: file.version,
        size: file.size,
        storage_path: file.storage_path,
        backup_status: file.backup_status,
        created_at: file.created_at,
        expires_at: file.expires_at,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Download file contents with primary-first, backup-fallback strategy
 */
export const downloadFile = async (req, res, next) => {
  try {
    const { file_id } = req.params;
    const currentUser = req.user;

    const file = await findFileById(file_id);
    if (!file) {
      return res.status(404).json({
        success: false,
        error: "File not found",
      });
    }

    const isOwner = file.uploader_uid === currentUser?.uid;
    const providedShareUrl = req.query?.share_url;
    const hasValidShare =
      !isOwner && providedShareUrl && providedShareUrl === file.share_url;

    if (!isOwner && !hasValidShare) {
      return res.status(403).json({
        success: false,
        error: "Access denied",
      });
    }

    const resolved = await resolveReadablePath(file.storage_path);
    if (!resolved) {
      return res.status(404).json({
        success: false,
        error: "File content missing",
      });
    }

    await AccessLog.create({
      file_id: file.file_id,
      accessed_by_uid: isOwner ? currentUser?.uid || "Owner" : "Guest",
      access_type: "download",
    });

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${file.filename}"`
    );
    res.setHeader("Content-Type", "application/octet-stream");

    const stream = fs.createReadStream(resolved.absolutePath);
    stream.on("error", (err) => next(err));
    stream.pipe(res);
  } catch (error) {
    next(error);
  }
};

/**
 * Delete file (owner only)
 */
export const deleteFile = async (req, res, next) => {
  try {
    const { file_id } = req.params;
    const uploader_uid = req.user.uid;

    const file = await findFileById(file_id);
    if (!file) {
      return res.status(404).json({
        success: false,
        error: "File not found",
      });
    }

    if (file.uploader_uid !== uploader_uid) {
      return res.status(403).json({
        success: false,
        error: "Only file owner can delete",
      });
    }

    await deleteEverywhere(file.storage_path);
    await deleteFileEverywhere(file_id);

    // Also delete access logs for this file
    await AccessLog.deleteMany({ file_id });

    res.status(200).json({
      success: true,
      message: "File deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user's files
 */
export const getUserFiles = async (req, res, next) => {
  try {
    const uploader_uid = req.user.uid;

    const primaryFiles = await FilesPrimary.find({ uploader_uid }).select(
      "file_id filename version size storage_path backup_status created_at expires_at"
    );

    const backupFiles = await FilesBackup.find({ uploader_uid }).select(
      "file_id filename version size storage_path backup_status created_at expires_at"
    );

    const deduped = new Map();
    primaryFiles.forEach((f) => deduped.set(f.file_id, f));
    backupFiles.forEach((f) => {
      if (!deduped.has(f.file_id)) {
        deduped.set(f.file_id, f);
      }
    });

    const files = Array.from(deduped.values());

    res.status(200).json({
      success: true,
      count: files.length,
      files,
    });
  } catch (error) {
    next(error);
  }
};
