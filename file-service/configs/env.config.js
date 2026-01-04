import { config } from "dotenv";

config({ path: `.env.${process.env.FILE_SERVICE_NODE_ENV || "development"}.local` });

export const {
  FILE_SERVICE_PORT,
  FILE_SERVICE_NODE_ENV,
  FILE_SERVICE_DB_URI,
  USER_SERVICE_URL,
  JWT_SECRET,
  SHARE_TOKEN_LENGTH,
  FILE_EXPIRY_HOURS,
  USER_SERVICE_TIMEOUT,
  USER_SERVICE_RETRY_ATTEMPTS,
  NODE_ENV,
  FILE_STORAGE_ROOT,
  FILE_BACKUP_ROOT,
  FILE_MAX_SIZE_BYTES,
  FILE_ALLOWED_MIME,
  FILE_BACKUP_MODE,
  FILE_BACKUP_RETRY_INTERVAL_MS,
  FILE_BACKUP_MAX_RETRIES,
} = process.env;

export const PORT = FILE_SERVICE_PORT;

// Storage defaults (10MB max, async backup, sane roots)
export const STORAGE_ROOT = FILE_STORAGE_ROOT || "./file-service/storage/primary";
export const BACKUP_ROOT = FILE_BACKUP_ROOT || "./file-backup";
export const MAX_FILE_SIZE_BYTES = parseInt(FILE_MAX_SIZE_BYTES || "10485760", 10);
export const ALLOWED_MIME = (FILE_ALLOWED_MIME || "application/pdf,image/png,image/jpeg,text/plain").split(",").map((t) => t.trim()).filter(Boolean);
export const BACKUP_MODE = (FILE_BACKUP_MODE || "async").toLowerCase();
export const BACKUP_RETRY_INTERVAL_MS = parseInt(FILE_BACKUP_RETRY_INTERVAL_MS || "30000", 10);
export const BACKUP_MAX_RETRIES = parseInt(FILE_BACKUP_MAX_RETRIES || "3", 10);

if (!FILE_SERVICE_DB_URI) {
  throw new Error("FILE_SERVICE_DB_URI is not defined in environment variables");
}

if (!USER_SERVICE_URL) {
  throw new Error("USER_SERVICE_URL is not defined in environment variables");
}

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined in environment variables");
}
