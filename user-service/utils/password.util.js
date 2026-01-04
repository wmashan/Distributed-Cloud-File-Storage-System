import bcrypt from "bcrypt";
import { BCRYPT_ROUNDS } from "../configs/env.config.js";

const rounds = parseInt(BCRYPT_ROUNDS) || 10;

/**
 * Hash a plain-text password
 * @param {string} password - Plain-text password
 * @returns {Promise<string>} Hashed password
 */
export const hashPassword = async (password) => {
  return await bcrypt.hash(password, rounds);
};

/**
 * Compare plain-text password with hashed password
 * @param {string} password - Plain-text password
 * @param {string} hash - Hashed password
 * @returns {Promise<boolean>} True if match, false otherwise
 */
export const comparePassword = async (password, hash) => {
  return await bcrypt.compare(password, hash);
};
