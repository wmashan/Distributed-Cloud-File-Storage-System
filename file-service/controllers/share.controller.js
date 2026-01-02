import File from "../models/file.model.js";
import AccessLog from "../models/accessLog.model.js";
import { generateShareToken } from "../utils/share.util.js";

/**
 * Generate share URL for a file
 */
export const generateShareUrl = async (req, res, next) => {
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
        error: "Only file owner can generate share URL",
      });
    }

    // Generate share token if not already present
    if (!file.share_url) {
      const shareToken = generateShareToken();
      file.share_url = shareToken;
      file.share_enabled = true;
      await file.save();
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
        error: "Only file owner can disable sharing",
      });
    }

    file.share_enabled = false;
    await file.save();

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

    const file = await File.findOne({ share_url, share_enabled: true });
    if (!file) {
      return res.status(404).json({
        success: false,
        error: "Shared file not found",
      });
    }

    if (file.status === "Expired") {
      return res.status(410).json({
        success: false,
        error: "File has expired",
      });
    }

    // Check download limit
    if (
      file.max_download_count &&
      file.current_download_count >= file.max_download_count
    ) {
      return res.status(429).json({
        success: false,
        error: "Download limit reached",
      });
    }

    // Increment download count
    file.current_download_count += 1;
    await file.save();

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
        region: file.region,
        created_date: file.created_date,
        expiration_time: file.expiration_time,
        downloads: file.current_download_count,
        max_downloads: file.max_download_count || "unlimited",
      },
    });
  } catch (error) {
    next(error);
  }
};
