import multer from "multer";
import path from "path";
import { MAX_FILE_SIZE_BYTES, ALLOWED_MIME } from "../configs/env.config.js";
import { getTempDir } from "../services/storage.service.js";

import fs from "fs";

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = getTempDir();
    // Ensure directory exists (robust against manual deletions)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(
      Math.random() * 1e6
    )}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (_req, file, cb) => {
  if (!ALLOWED_MIME.length || ALLOWED_MIME.includes(file.mimetype)) {
    return cb(null, true);
  }
  cb(new Error("Unsupported MIME type"));
};

export const uploadSingle = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter,
}).single("file");
