import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const fileSchema = new mongoose.Schema(
  {
    file_id: {
      type: String,
      default: uuidv4,
      unique: true,
      sparse: true,
      index: true,
    },
    uploader_uid: {
      type: String,
      required: true,
      index: true,
    },
    filename: {
      type: String,
      required: true,
    },
    file_hash: {
      type: String,
      required: true,
      unique: true,
      sparse: true,
      index: true,
    },
    size: {
      type: Number,
      required: true,
    },
    region: {
      type: String,
      required: true,
    },
    storage_path: {
      type: String,
      required: true,
    },
    share_url: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    share_enabled: {
      type: Boolean,
      default: false,
    },
    max_download_count: {
      type: Number,
      default: null,
    },
    current_download_count: {
      type: Number,
      default: 0,
    },
    created_date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    expiration_time: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["Available", "Marked for Deletion", "Expired"],
      default: "Available",
    },
  },
  {
    timestamps: { createdAt: "upload_timestamp", updatedAt: "updated_at" },
  }
);

// Pre-save hook to set expiration_time
fileSchema.pre("save", function (next) {
  if (!this.expiration_time) {
    const expiryHours = parseInt(process.env.FILE_EXPIRY_HOURS) || 48;
    this.expiration_time = new Date(Date.now() + expiryHours * 60 * 60 * 1000);
  }
  next();
});

// TTL Index - Auto-deletes documents when expiration_time is reached
fileSchema.index({ expiration_time: 1 }, { expireAfterSeconds: 0 });

const File = mongoose.model("File", fileSchema);
export default File;
