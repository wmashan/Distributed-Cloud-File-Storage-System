import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

const userSchema = new mongoose.Schema({
    user_id: { 
        type: String, 
        default: uuidv4, 
        unique: true 
    },
    username: { 
        type: String, 
        required: true, 
        unique: true, 
        trim: true 
    },
    api_key: { 
        type: String, 
        unique: true, 
        index: true 
    },
    role: { 
        type: String, 
        enum: ['Admin', 'User'], 
        default: 'User' 
    },
    account_status: { 
        type: String, 
        enum: ['active', 'suspended'], 
        default: 'active' 
    }
}, { 
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } 
});

// Auto-generate API key before saving a new user
userSchema.pre('save', function(next) {
    if (!this.api_key) {
        this.api_key = crypto.randomBytes(32).toString('hex');
    }
    next();
});

const User = mongoose.model('User', userSchema);
export default User;