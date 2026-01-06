import { config } from "dotenv";

config({
  path: `.env.${process.env.USER_SERVICE_NODE_ENV || "development"}.local`,
});

export const {
  USER_SERVICE_PORT,
  USER_SERVICE_NODE_ENV,
  DB_URI_PRIMARY: _DB_URI_PRIMARY,
  DB_URI_BACKUP: _DB_URI_BACKUP,
  USER_SERVICE_DB_URI,
  JWT_SECRET,
  JWT_EXPIRY,
  BCRYPT_ROUNDS,
  NODE_ENV,
} = process.env;

export const PORT = USER_SERVICE_PORT;

// --- Smart Fallback Logic ---
let derivedPrimary = _DB_URI_PRIMARY;
let derivedBackup = _DB_URI_BACKUP;

if ((!derivedPrimary || !derivedBackup) && USER_SERVICE_DB_URI) {
  console.warn(
    "⚠️  DB_URI_PRIMARY/BACKUP not found. Deriving from USER_SERVICE_DB_URI..."
  );
  try {
    const uriParts = USER_SERVICE_DB_URI.split("?");
    const baseUri = uriParts[0];
    const options = uriParts[1] ? `?${uriParts[1]}` : "";

    if (baseUri.endsWith("/")) {
      derivedPrimary = `${baseUri}cloud-storage-user-primary${options}`;
      derivedBackup = `${baseUri}cloud-storage-user-backup${options}`;
    } else {
      derivedPrimary = `${baseUri}-primary${options}`;
      derivedBackup = `${baseUri}-backup${options}`;
    }
  } catch (err) {
    console.error("❌ Failed to derive DB URIs:", err);
  }
}

export const FINAL_DB_URI_PRIMARY = derivedPrimary;
export const FINAL_DB_URI_BACKUP = derivedBackup;

if (!FINAL_DB_URI_PRIMARY || !FINAL_DB_URI_BACKUP) {
  throw new Error(
    "DB_URI_PRIMARY and DB_URI_BACKUP (or legacy USER_SERVICE_DB_URI) must be defined"
  );
}

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined in environment variables");
}
