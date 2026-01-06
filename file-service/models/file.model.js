import mongoose from "mongoose";

import { v4 as uuidv4 } from "uuid";
import {
  primaryConnection,
  backupConnection,
} from "../database/mongodb.database.js";

const fileSchema = new mongoose.Schema({
  file_id: {
    type: String,
    default: uuidv4,
    unique: true,
    index: true,
  },
  uploader_uid: {
    type: String,
    required: true,
    index: true,
  },
  filename: {
    type: String,
    required: true,
  },
  version_key: {
    type: String,
    required: true,
    index: true,
  },
  version: {
    type: Number,
    required: true,
    default: 1,
  },
  file_hash: {
    type: String,
    required: true,
    unique: true,
  },
  size: {
    type: Number,
    required: true,
  },
  storage_path: {
    type: String,
    required: true,
  },
  share_url: {
    type: String,
    unique: true,
    sparse: true,
  },
  backup_path: {
    type: String,
  },
  backup_status: {
    type: String,
    enum: ["pending", "completed", "failed", "not_required"],
    default: "pending",
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
  expires_at: {
    type: Date,
    required: true,
    index: { expires: 0 },
  },
});

fileSchema.index({ version_key: 1, version: 1 }, { unique: true });

// Ensure a default 48-hour expiry when not provided by caller.
fileSchema.pre("validate", function (next) {
  if (!this.expires_at) {
    const defaultExpiry = 48 * 60 * 60 * 1000;
    this.expires_at = new Date(Date.now() + defaultExpiry);
  }
  next();
});

// Bind the same schema to primary and backup collections.
// Bind the same schema to primary and backup collections.
export const FilesPrimary = primaryConnection.model(
  "FilesPrimary",
  fileSchema,
  "files"
);
export const FilesBackup = backupConnection.model(
  "FilesBackup",
  fileSchema,
  "files"
);

export const findFileById = async (file_id) => {
  let file = await FilesPrimary.findOne({ file_id });
  if (!file) {
    file = await FilesBackup.findOne({ file_id });
  }
  return file;
};

export const findFileByHash = async (file_hash) => {
  let file = await FilesPrimary.findOne({ file_hash });
  if (!file) {
    file = await FilesBackup.findOne({ file_hash });
  }
  return file;
};

export const findFileByShareUrl = async (share_url) => {
  let file = await FilesPrimary.findOne({ share_url });
  if (!file) {
    file = await FilesBackup.findOne({ share_url });
  }
  return file;
};

export const findLatestVersionByKey = async (version_key) => {
  const primary = await FilesPrimary.findOne({ version_key }).sort({
    version: -1,
  });
  if (primary) return primary;
  return FilesBackup.findOne({ version_key }).sort({ version: -1 });
};

export const nextVersionForKey = async (uploader_uid, filename) => {
  const version_key = `${uploader_uid}:${filename}`;
  const latest = await findLatestVersionByKey(version_key);
  return { version_key, nextVersion: latest ? latest.version + 1 : 1 };
};

export const mirrorFileToBackup = async (fileDoc) => {
  try {
    const payload = fileDoc.toObject ? fileDoc.toObject() : fileDoc;
    delete payload._id;
    await FilesBackup.updateOne({ file_id: payload.file_id }, payload, {
      upsert: true,
    });
  } catch (error) {
    if (error.code !== 11000) {
      console.error("[File-Service] Backup mirror failed", error);
    }
  }
};

export const deleteFileEverywhere = async (file_id) => {
  await Promise.all([
    FilesPrimary.deleteOne({ file_id }),
    FilesBackup.deleteOne({ file_id }),
  ]);
};

export default FilesPrimary;
