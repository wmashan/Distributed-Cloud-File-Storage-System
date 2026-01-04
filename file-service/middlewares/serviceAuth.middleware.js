/**
 * Service-to-Service authentication middleware
 * Used for internal API calls between microservices
 */

// Simple hardcoded service credentials (in production, use OAuth or mTLS)
const SERVICE_CREDENTIALS = {
  "file-service": process.env.FILE_SERVICE_SECRET || "file-service-secret",
};

/**
 * Verify inter-service requests
 */
export const verifyServiceAuth = (req, res, next) => {
  try {
    const serviceId = req.headers["x-service-id"];
    const serviceSecret = req.headers["x-service-secret"];

    if (!serviceId || !serviceSecret) {
      return res.status(401).json({
        success: false,
        error: "Service credentials missing",
      });
    }

    if (!SERVICE_CREDENTIALS[serviceId] || SERVICE_CREDENTIALS[serviceId] !== serviceSecret) {
      return res.status(403).json({
        success: false,
        error: "Invalid service credentials",
      });
    }

    req.serviceId = serviceId;
    next();
  } catch (error) {
    next(error);
  }
};

export default verifyServiceAuth;
