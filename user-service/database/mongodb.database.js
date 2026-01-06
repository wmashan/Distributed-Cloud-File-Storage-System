import mongoose from "mongoose";
import {
  FINAL_DB_URI_PRIMARY,
  FINAL_DB_URI_BACKUP,
  USER_SERVICE_NODE_ENV,
} from "../configs/env.config.js";

const connectToDatabase = async () => {
  try {
    // We don't perform a blocking await here for createConnection as it returns a connection instance immediately.
    // However, we should listen to events to ensure they are connected.
    console.log(
      `[User-Service] Initializing distributed database connections...`
    );

    // Connections are established when models are used or explicitly opened.
    // Mongoose 6+ createConnection returns a connection instance.
  } catch (error) {
    console.error("[User-Service] Error initializing databases:", error);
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
  console.log("[User-Service] Primary DB Connected")
);
primaryConnection.on("error", (err) =>
  console.error("[User-Service] Primary DB Error:", err)
);

backupConnection.on("connected", () =>
  console.log("[User-Service] Backup DB Connected")
);
backupConnection.on("error", (err) =>
  console.error("[User-Service] Backup DB Error:", err)
);

export default connectToDatabase;
