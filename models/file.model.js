import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const fileSchema = new mongoose.Schema({
    file_id: { 
        type: String, 
        default: uuidv4, 
        unique: true 
    },
    owner_id: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    filename: { type: String, required: true },
    file_hash: { type: String, required: true, index: true }, 
    size: { type: Number, required: true }, // in bytes
    
    // Cloud/Distributed metadata
    region: { type: String, required: true }, 
    storage_path: { type: String, required: true }, 
    
    // Expiration Logic
    max_download_count: { type: Number, default: 5 },
    current_download_count: { type: Number, default: 0 },
    
    // This Date field works with the index below to auto-delete
    expiration_time: { 
        type: Date, 
        required: true 
    },
    
    status: { 
        type: String, 
        enum: ['Available', 'Marked for Deletion', 'Expired'], 
        default: 'Available' 
    }
}, { 
    timestamps: { createdAt: 'upload_timestamp' } 
});

// IMPORTANT: The TTL Index
// This tells MongoDB to delete the document when the 'expiration_time' is reached.
fileSchema.index({ expiration_time: 1 }, { expireAfterSeconds: 0 });

const File = mongoose.model('File', fileSchema);
export default File;