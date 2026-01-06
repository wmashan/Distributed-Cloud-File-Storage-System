import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";
import { primaryConnection } from "../database/mongodb.database.js";

const backupJobSchema = new mongoose.Schema({
  job_id: {
    type: String,
    default: uuidv4,
    unique: true,
    index: true,
  },
  file_id: {
    type: String,
    required: true,
    index: true,
  },
  src_path: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ["PENDING", "PROCESSING", "COMPLETED", "FAILED", "DEAD"],
    default: "PENDING",
    index: true,
  },
  attempts: {
    type: Number,
    default: 0,
  },
  last_error: {
    type: String,
  },
  next_retry: {
    type: Date,
    default: Date.now,
    index: true,
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
  updated_at: {
    type: Date,
    default: Date.now,
  },
});

backupJobSchema.pre("save", function (next) {
  this.updated_at = Date.now();
  next();
});

// We store jobs in the Primary DB so the upload transaction (if we had one) or logic is co-located.
const BackupJob = primaryConnection.model("BackupJob", backupJobSchema);

export default BackupJob;
