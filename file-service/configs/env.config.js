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
} = process.env;

export const PORT = FILE_SERVICE_PORT;

if (!FILE_SERVICE_DB_URI) {
  throw new Error("FILE_SERVICE_DB_URI is not defined in environment variables");
}

if (!USER_SERVICE_URL) {
  throw new Error("USER_SERVICE_URL is not defined in environment variables");
}

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined in environment variables");
}
