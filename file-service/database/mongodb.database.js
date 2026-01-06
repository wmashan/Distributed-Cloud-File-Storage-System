import mongoose from "mongoose";
import {
  FINAL_DB_URI_PRIMARY,
  FINAL_DB_URI_BACKUP,
  FILE_SERVICE_NODE_ENV,
} from "../configs/env.config.js";

const connectToDatabase = async () => {
  try {
    console.log(
      `[File-Service] Initializing distributed database connections...`
    );
  } catch (error) {
    console.error("[File-Service] Error initializing databases:", error);
    process.exit(1);
  }
};

export const primaryConnection = mongoose.createConnection(
  FINAL_DB_URI_PRIMARY,
  {
    maxPoolSize: 10,
  }
);

export const backupConnection = mongoose.createConnection(FINAL_DB_URI_BACKUP, {
  maxPoolSize: 10,
});

primaryConnection.on("connected", () =>
  console.log("[File-Service] Primary DB Connected")
);
primaryConnection.on("error", (err) =>
  console.error("[File-Service] Primary DB Error:", err)
);

backupConnection.on("connected", () =>
  console.log("[File-Service] Backup DB Connected")
);
backupConnection.on("error", (err) =>
  console.error("[File-Service] Backup DB Error:", err)
);

export default connectToDatabase;
