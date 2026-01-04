/**
 * Error handling middleware
 */
const errorMiddleware = (err, req, res, next) => {
  const error = {
    statusCode: err.statusCode || 500,
    message: err.message || "Server Error",
    ...err,
  };

  console.error("[User-Service Error]", err);

  // Mongoose CastError (invalid ObjectId)
  if (err.name === "CastError") {
    error.message = `Resource not found with id of ${err.value}`;
    error.statusCode = 404;
  }
  // Mongoose duplicate key
  else if (err.code === 11000) {
    error.message = "Duplicate field value entered";
    error.statusCode = 400;
  }
  // Mongoose validation error
  else if (err.name === "ValidationError") {
    error.message = Object.values(err.errors)
      .map((val) => val.message)
      .join(", ");
    error.statusCode = 400;
  }
  // JWT errors
  else if (err.name === "JsonWebTokenError") {
    error.message = "Invalid token";
    error.statusCode = 401;
  } else if (err.name === "TokenExpiredError") {
    error.message = "Token expired";
    error.statusCode = 401;
  }

  res.status(error.statusCode).json({
    success: false,
    error: error.message,
  });
};

export default errorMiddleware;
