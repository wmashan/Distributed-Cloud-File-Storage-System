/**
 * TTL (Time-To-Live) utility functions
 */

/**
 * Get expiration time based on hours from now
 * @param {number} hours - Number of hours from now
 * @returns {Date} Expiration timestamp
 */
export const getExpirationTime = (hours = 48) => {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
};

/**
 * Check if a date has expired
 * @param {Date} expirationDate - Date to check
 * @returns {boolean} True if expired
 */
export const isExpired = (expirationDate) => {
  return new Date() > new Date(expirationDate);
};

/**
 * Get remaining time in hours
 * @param {Date} expirationDate - Date to check
 * @returns {number} Hours remaining
 */
export const getHoursRemaining = (expirationDate) => {
  const now = new Date();
  const expDate = new Date(expirationDate);
  const diffMs = expDate - now;
  return Math.max(0, diffMs / (1000 * 60 * 60));
};
