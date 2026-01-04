import jwt from "jsonwebtoken";
import { JWT_SECRET, JWT_EXPIRY } from "../configs/env.config.js";

/**
 * Generate JWT token for user
 * @param {Object} user - User object with uid, username, role
 * @returns {string} JWT token
 */
export const generateToken = (user) => {
  const payload = {
    uid: user.uid,
    username: user.username,
    role: user.role,
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY });
};

/**
 * Verify JWT token
 * @param {string} token - JWT token
 * @returns {Object|null} Decoded payload or null if invalid
 */
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

/**
 * Decode JWT token without verification
 * @param {string} token - JWT token
 * @returns {Object|null} Decoded payload or null if invalid
 */
export const decodeToken = (token) => {
  try {
    return jwt.decode(token);
  } catch (error) {
    return null;
  }
};
