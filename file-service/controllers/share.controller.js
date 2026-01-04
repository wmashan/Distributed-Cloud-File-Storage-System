import { findFileById, findFileByShareUrl, mirrorFileToBackup } from "../models/file.model.js";
import AccessLog from "../models/accessLog.model.js";
import { generateShareToken } from "../utils/share.util.js";

/**
 * Generate share URL for a file
 */
export const generateShareUrl = async (req, res, next) => {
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
        error: "Only file owner can generate share URL",
      });
    }

    // Generate share token if not already present
    if (!file.share_url) {
      const shareToken = generateShareToken();
      file.share_url = shareToken;
      await file.save();
      await mirrorFileToBackup(file);
    }

    // Log share generation
    await AccessLog.create({
      file_id: file.file_id,
      accessed_by_uid: uploader_uid,
      access_type: "share_generated",
    });

    res.status(200).json({
      success: true,
      message: "Share URL generated",
      share_url: file.share_url,
      share_link: `/api/file/share/${file.share_url}`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Disable sharing for a file
 */
export const disableSharing = async (req, res, next) => {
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
        error: "Only file owner can disable sharing",
      });
    }

    file.share_url = null;
    await file.save();
    await mirrorFileToBackup(file);

    res.status(200).json({
      success: true,
      message: "Sharing disabled for file",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Public access to shared file (by share_url)
 */
export const getSharedFile = async (req, res, next) => {
  try {
    const { share_url } = req.params;
    const clientIp = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers["user-agent"];

    const file = await findFileByShareUrl(share_url);
    if (!file) {
      return res.status(404).json({
        success: false,
        error: "Shared file not found",
      });
    }

    // Log access
    await AccessLog.create({
      file_id: file.file_id,
      accessed_by_uid: "Guest",
      ip_address: clientIp,
      user_agent: userAgent,
      access_type: "download",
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
