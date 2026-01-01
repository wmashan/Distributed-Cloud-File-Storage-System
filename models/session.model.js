import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const sessionSchema = new mongoose.Schema({
    session_id: { 
        type: String, 
        default: uuidv4, 
        unique: true,
        index: true 
    },
    file_id: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'File', 
        required: true 
    },
    is_valid: { 
        type: Boolean, 
        default: true 
    },
    // Sessions can have their own shorter expiry (e.g., 24 hours)
    expires_at: { 
        type: Date, 
        default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) 
    }
}, { 
    timestamps: { createdAt: 'created_at' } 
});

// TTL Index for sessions
sessionSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

const Session = mongoose.model('Session', sessionSchema);
export default Session;