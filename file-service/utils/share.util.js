import crypto from "crypto";

/**
 * Generate a random share URL token
 * @param {number} length - Token length (default 32)
 * @returns {string} Random hex token
 */
export const generateShareToken = (length = 32) => {
  return crypto.randomBytes(length / 2).toString("hex");
};

/**
 * Validate share token format
 * @param {string} token - Token to validate
 * @returns {boolean} True if valid format
 */
export const validateShareToken = (token) => {
  return typeof token === "string" && token.length >= 16;
};
