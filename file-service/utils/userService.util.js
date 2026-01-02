import axios from "axios";
import { USER_SERVICE_URL, USER_SERVICE_TIMEOUT, USER_SERVICE_RETRY_ATTEMPTS } from "../configs/env.config.js";

const client = axios.create({
  baseURL: USER_SERVICE_URL,
  timeout: parseInt(USER_SERVICE_TIMEOUT) || 5000,
});

// Simple in-memory cache for verified users (5 minutes TTL)
const userCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

/**
 * Verify JWT token with User-Service
 * @param {string} token - JWT token
 * @returns {Promise<Object|null>} User object or null
 */
export const verifyUserToken = async (token) => {
  try {
    const cacheKey = `token_${token}`;
    const cached = userCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.user;
    }

    const response = await client.post("/api/auth/verify", {}, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.data.success && response.data.user) {
      userCache.set(cacheKey, {
        user: response.data.user,
        timestamp: Date.now(),
      });
      return response.data.user;
    }

    return null;
  } catch (error) {
    console.error("[User-Service Client] Token verification failed:", error.message);
    return null;
  }
};

/**
 * Validate user exists by uid
 * @param {string} uid - User UID
 * @returns {Promise<Object|null>} User object or null
 */
export const validateUserExists = async (uid) => {
  try {
    const cacheKey = `uid_${uid}`;
    const cached = userCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.user;
    }

    const response = await client.get(`/api/auth/validate/${uid}`);

    if (response.data.success && response.data.user) {
      userCache.set(cacheKey, {
        user: response.data.user,
        timestamp: Date.now(),
      });
      return response.data.user;
    }

    return null;
  } catch (error) {
    console.error(`[User-Service Client] User validation failed for uid ${uid}:`, error.message);
    return null;
  }
};

/**
 * Check if User-Service is reachable
 * @returns {Promise<boolean>} True if reachable
 */
export const isUserServiceReachable = async () => {
  try {
    const response = await client.get("/api/health", {
      timeout: 2000,
    });
    return response.status === 200;
  } catch (error) {
    console.error("[User-Service Client] Health check failed:", error.message);
    return false;
  }
};

/**
 * Clear cache
 */
export const clearCache = () => {
  userCache.clear();
};

export default {
  verifyUserToken,
  validateUserExists,
  isUserServiceReachable,
  clearCache,
};
