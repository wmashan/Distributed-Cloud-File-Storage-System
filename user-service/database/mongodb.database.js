import mongoose from "mongoose";
import { USER_SERVICE_DB_URI, USER_SERVICE_NODE_ENV } from "../configs/env.config.js";

const connectToDatabase = async () => {
  try {
    await mongoose.connect(USER_SERVICE_DB_URI);
    console.log(`[User-Service] Connected to MongoDB in ${USER_SERVICE_NODE_ENV} mode`);
  } catch (error) {
    console.error("[User-Service] Error connecting to MongoDB:", error);
    process.exit(1);
  }
};

export default connectToDatabase;
