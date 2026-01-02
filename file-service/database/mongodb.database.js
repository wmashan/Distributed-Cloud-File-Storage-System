import mongoose from "mongoose";
import { FILE_SERVICE_DB_URI, FILE_SERVICE_NODE_ENV } from "../configs/env.config.js";

const connectToDatabase = async () => {
  try {
    await mongoose.connect(FILE_SERVICE_DB_URI);
    console.log(`[File-Service] Connected to MongoDB in ${FILE_SERVICE_NODE_ENV} mode`);
  } catch (error) {
    console.error("[File-Service] Error connecting to MongoDB:", error);
    process.exit(1);
  }
};

export default connectToDatabase;
