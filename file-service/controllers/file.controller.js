import File from "../models/file.model.js";
import AccessLog from "../models/accessLog.model.js";

/**
 * Upload file metadata
 */
export const uploadFile = async (req, res, next) => {
  try {
    const { filename, file_hash, size } = req.body;
    const uploader_uid = req.user.uid;

    // Validation
    if (!filename || !file_hash || !size) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields",
      });
    }

    // Check if file already exists (by hash)
    const existingFile = await File.findOne({ file_hash });
    if (existingFile) {
      return res.status(409).json({
        success: false,
        error: "File with this hash already exists",
      });
    }

    const newFile = await File.create({
      uploader_uid,
      filename,
      file_hash,
      size,
    });

    res.status(201).json({
      success: true,
      message: "File metadata uploaded",
      file: {
        file_id: newFile.file_id,
        filename: newFile.filename,
        size: newFile.size,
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

    const file = await File.findOne({ file_id });
    if (!file) {
      return res.status(404).json({
        success: false,
        error: "File not found",
      });
    }

    // Check ownership
    const isOwner = file.uploader_uid === currentUser?.uid;
    if (!isOwner) {
      return res.status(403).json({
        success: false,
        error: "Access denied",
      });
    }

    // Log access
    await AccessLog.create({
      file_id: file.file_id,
      accessed_by_uid: currentUser?.uid || "Guest",
      access_type: "preview",
    });

    res.status(200).json({
      success: true,
      file: {
        file_id: file.file_id,
        filename: file.filename,
        size: file.size,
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

    const file = await File.findOne({ file_id });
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

    await File.deleteOne({ file_id });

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

    const files = await File.find({ uploader_uid }).select(
      "file_id filename size created_at expires_at"
    );

    res.status(200).json({
      success: true,
      count: files.length,
      files,
    });
  } catch (error) {
    next(error);
  }
};
