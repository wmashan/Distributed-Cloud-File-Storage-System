import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";
import { primaryConnection } from "../database/mongodb.database.js";

const accessLogSchema = new mongoose.Schema(
  {
    access_log_id: {
      type: String,
      default: uuidv4,
      unique: true,
      sparse: true,
      index: true,
    },
    file_id: {
      type: String,
      required: true,
      index: true,
    },
    accessed_by_uid: {
      type: String,
      index: true,
    },
    ip_address: {
      type: String,
    },
    user_agent: {
      type: String,
    },
    access_type: {
      type: String,
      enum: ["download", "preview", "share_generated"],
      default: "download",
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

// TTL Index - Auto-deletes documents after 90 days
// 7776000 seconds = 90 days
accessLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 });

const AccessLog = primaryConnection.model("AccessLog", accessLogSchema);
export default AccessLog;
