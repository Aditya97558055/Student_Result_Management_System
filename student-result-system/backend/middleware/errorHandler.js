/**
 * middleware/errorHandler.js — Global Express Error Handler
 * Catches all errors thrown by controllers and formats consistent responses.
 */

const logger = require("../utils/logger");

/**
 * Handles Mongoose validation errors
 */
const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map((el) => ({
    field: el.path,
    message: el.message,
  }));
  return {
    statusCode: 400,
    message: "Validation failed",
    errors,
  };
};

/**
 * Handles Mongoose duplicate key errors (unique constraint violations)
 */
const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  return {
    statusCode: 409,
    message: `Duplicate value: '${value}' already exists for field '${field}'.`,
  };
};

/**
 * Handles invalid Mongoose ObjectId
 */
const handleCastError = (err) => {
  return {
    statusCode: 400,
    message: `Invalid ${err.path}: '${err.value}' is not a valid ID.`,
  };
};

/**
 * Main error handling middleware
 * Must have 4 parameters (err, req, res, next) for Express to recognize it as error handler
 */
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";
  let errors = null;

  // Log all errors
  logger.error(`${req.method} ${req.originalUrl} — ${statusCode}: ${message}`);
  if (process.env.NODE_ENV === "development") {
    logger.error(err.stack);
  }

  // Handle specific error types
  if (err.name === "ValidationError") {
    const handled = handleValidationError(err);
    statusCode = handled.statusCode;
    message = handled.message;
    errors = handled.errors;
  } else if (err.code === 11000) {
    const handled = handleDuplicateKeyError(err);
    statusCode = handled.statusCode;
    message = handled.message;
  } else if (err.name === "CastError") {
    const handled = handleCastError(err);
    statusCode = handled.statusCode;
    message = handled.message;
  } else if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token. Please log in again.";
  } else if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token has expired. Please log in again.";
  }

  const response = {
    success: false,
    message,
    ...(errors && { errors }),
    // Include stack trace only in development
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  };

  res.status(statusCode).json(response);
};

/**
 * Async wrapper to catch errors in async controller functions
 * Eliminates repetitive try/catch blocks.
 * Usage: router.get("/", asyncHandler(controller.getAll))
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Create a custom AppError with status code
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = errorHandler;
module.exports.asyncHandler = asyncHandler;
module.exports.AppError = AppError;
