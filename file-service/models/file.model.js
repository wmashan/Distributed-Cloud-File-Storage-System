import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const fileSchema = new mongoose.Schema({
  // Unique ID for the file (Distributed System Primary Key)
  file_id: {
    type: String,
    default: uuidv4,
    unique: true,
    index: true,
  },
  // Reference to the User Service UID
  uploader_uid: {
    type: String,
    required: true,
    index: true,
  },
  filename: {
    type: String,
    required: true,
  },
  // Used for deduplication (Idempotency)
  file_hash: {
    type: String,
    required: true,
    unique: true,
  },
  size: {
    type: Number,
    required: true,
  },
  // The URL generated for sharing
  share_url: {
    type: String,
    unique: true,
    sparse: true, 
  },
  // Your requirement: Default 48-hour expiration
  created_at: {
    type: Date,
    default: Date.now,
  },
  // Required for the TTL logic
  expires_at: {
    type: Date,
    required: true,
    index: { expires: 0 } // MongoDB automatically deletes the doc at this timestamp
  }
});

// Logic to ensure the 48-hour default is always set if not provided
fileSchema.pre("validate", function (next) {
  if (!this.expires_at) {
    const defaultExpiry = 48 * 60 * 60 * 1000; // 48 Hours
    this.expires_at = new Date(Date.now() + defaultExpiry);
  }
  next();
});

const File = mongoose.model("File", fileSchema);
export default File;