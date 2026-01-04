import FilesPrimary, {
  FilesBackup,
  findFileById,
  findFileByHash,
  mirrorFileToBackup,
  deleteFileEverywhere,
} from "../models/file.model.js";
import AccessLog from "../models/accessLog.model.js";

/**
 * Upload file metadata
 */
export const uploadFile = async (req, res, next) => {
  try {
    const { filename, file_hash, size, storage_path } = req.body;
    const uploader_uid = req.user.uid;

    // Validation
    if (!filename || !file_hash || !size || !storage_path) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields",
      });
    }

    // Check if file already exists (by hash) across primary/backup
    const existingFile = await findFileByHash(file_hash);
    if (existingFile) {
      return res.status(409).json({
        success: false,
        error: "File with this hash already exists",
      });
    }

    const newFile = await FilesPrimary.create({
      uploader_uid,
      filename,
      file_hash,
      size,
      storage_path,
    });

    await mirrorFileToBackup(newFile);

    res.status(201).json({
      success: true,
      message: "File metadata uploaded",
      file: {
        file_id: newFile.file_id,
        filename: newFile.filename,
        size: newFile.size,
        storage_path: newFile.storage_path,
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
    const hasValidShare = !isOwner && providedShareUrl && providedShareUrl === file.share_url;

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
        size: file.size,
        storage_path: file.storage_path,
        created_at: file.created_at,
        expires_at: file.expires_at,
      },
    });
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
      "file_id filename size storage_path created_at expires_at"
    );

    const backupFiles = await FilesBackup.find({ uploader_uid }).select(
      "file_id filename size storage_path created_at expires_at"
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
