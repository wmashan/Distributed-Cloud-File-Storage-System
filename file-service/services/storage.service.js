import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import crypto from "crypto";
import {
  STORAGE_ROOT,
  BACKUP_ROOT,
  BACKUP_MODE,
} from "../configs/env.config.js";
import FilesPrimary, { FilesBackup } from "../models/file.model.js";

const TEMP_DIR = path.join(STORAGE_ROOT, "tmp");

/** Ensure storage directories exist. */
export const initStorage = async () => {
  await Promise.all([
    fsp.mkdir(STORAGE_ROOT, { recursive: true }),
    fsp.mkdir(BACKUP_ROOT, { recursive: true }),
    fsp.mkdir(TEMP_DIR, { recursive: true }),
  ]);
};

export const getTempDir = () => TEMP_DIR;

export const buildRelativePath = (
  uploaderUid,
  fileHash,
  version,
  originalName
) => path.posix.join(uploaderUid, fileHash, `v${version}`, originalName);

export const computeFileHash = (filePath) =>
  new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    const stream = fs.createReadStream(filePath);

    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", (err) => reject(err));
    stream.on("end", () => resolve(hash.digest("hex")));
  });

/** Move temp file into primary storage at the provided relative path. */
export const finalizePrimaryWrite = async (tempPath, relativePath) => {
  const targetPath = path.join(STORAGE_ROOT, relativePath);
  await fsp.mkdir(path.dirname(targetPath), { recursive: true });
  await fsp.rename(tempPath, targetPath);
  return targetPath;
};

export const copyToBackup = async (relativePath) => {
  const sourcePath = path.join(STORAGE_ROOT, relativePath);
  const targetPath = path.join(BACKUP_ROOT, relativePath);
  await fsp.mkdir(path.dirname(targetPath), { recursive: true });
  await fsp.copyFile(sourcePath, targetPath);
  return targetPath;
};

export const markBackupStatus = async (relativePath, status) => {
  try {
    await Promise.all([
      FilesPrimary.updateOne(
        { storage_path: relativePath },
        { backup_status: status }
      ),
      FilesBackup.updateOne(
        { storage_path: relativePath },
        { backup_status: status }
      ),
    ]);
  } catch (err) {
    console.error(
      `[Storage-Service] Failed to update backup status for ${relativePath}`,
      err
    );
  }
};

export const deleteEverywhere = async (relativePath) => {
  const targets = [
    path.resolve(STORAGE_ROOT, relativePath),
    path.resolve(BACKUP_ROOT, relativePath),
  ];

  console.log(`[File-Service] Attempting to delete files at:`, targets);

  await Promise.all(
    targets.map(async (p) => {
      try {
        await fsp.unlink(p);
        console.log(`[File-Service] Successfully deleted file: ${p}`);
      } catch (err) {
        if (err.code === "ENOENT") {
          console.warn(
            `[File-Service] File not found for deletion (already gone?): ${p}`
          );
        } else {
          console.error(`[File-Service] Failed to delete ${p}`, err);
        }
      }
    })
  );
};

export const resolveReadablePath = async (relativePath) => {
  const primary = path.join(STORAGE_ROOT, relativePath);
  const backup = path.join(BACKUP_ROOT, relativePath);

  if (await exists(primary))
    return { absolutePath: primary, source: "primary" };
  if (await exists(backup)) return { absolutePath: backup, source: "backup" };
  return null;
};

const exists = async (p) => {
  try {
    await fsp.access(p);
    return true;
  } catch (err) {
    return false;
  }
};
