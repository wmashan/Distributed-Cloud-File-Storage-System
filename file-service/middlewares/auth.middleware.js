import { verifyUserToken, isUserServiceReachable } from "../utils/userService.util.js";

let userServiceHealthCache = { status: true, timestamp: 0 };
const HEALTH_CHECK_INTERVAL = 30 * 1000; // Check every 30 seconds

/**
 * Verify JWT token middleware
 */
export const authenticateUser = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        error: "Token is missing",
      });
    }

    // Check if User-Service is available
    const now = Date.now();
    if (now - userServiceHealthCache.timestamp > HEALTH_CHECK_INTERVAL) {
      userServiceHealthCache.status = await isUserServiceReachable();
      userServiceHealthCache.timestamp = now;
    }

    if (!userServiceHealthCache.status) {
      return res.status(503).json({
        success: false,
        error: "User-Service is temporarily unavailable",
      });
    }

    const user = await verifyUserToken(token);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: "Invalid or expired token",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Optional authentication middleware
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (token) {
      const user = await verifyUserToken(token);
      if (user) {
        req.user = user;
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Admin-only middleware
 */
export const adminOnly = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== "Admin") {
      return res.status(403).json({
        success: false,
        error: "Access denied. Admin privileges required",
      });
    }
    next();
  } catch (error) {
    next(error);
  }
};
