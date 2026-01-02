import { config } from "dotenv";

config({ path: `.env.${process.env.USER_SERVICE_NODE_ENV || "development"}.local` });

export const {
  USER_SERVICE_PORT,
  USER_SERVICE_NODE_ENV,
  USER_SERVICE_DB_URI,
  JWT_SECRET,
  JWT_EXPIRY,
  BCRYPT_ROUNDS,
  NODE_ENV,
} = process.env;

export const PORT = USER_SERVICE_PORT;

if (!USER_SERVICE_DB_URI) {
  throw new Error("USER_SERVICE_DB_URI is not defined in environment variables");
}

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined in environment variables");
}
