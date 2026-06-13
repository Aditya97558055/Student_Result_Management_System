/**
 * controllers/auth.controller.js — Authentication Controller
 * Handles login, logout, and profile operations.
 */

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Student = require("../models/Student");
const logger = require("../utils/logger");
const { asyncHandler, AppError } = require("../middleware/errorHandler");

// ─── Utility: Generate JWT Token ─────────────────────────────────────────────
const generateToken = (userId, role) => {
  return jwt.sign(
    { id: userId, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
};

// ─── Utility: Build response user object (no password) ───────────────────────
const buildUserResponse = async (user) => {
  const base = {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    lastLogin: user.lastLogin,
    createdAt: user.createdAt,
  };

  // Attach student profile if role is student
  if (user.role === "student" && user.studentProfile) {
    const studentProfile = await Student.findById(user.studentProfile).select(
      "rollNumber class section academicYear gender"
    );
    base.studentProfile = studentProfile;
  }

  // Attach assigned subjects if role is teacher
  if (user.role === "teacher") {
    base.assignedSubjects = user.assignedSubjects;
  }

  return base;
};

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
/**
 * Authenticates user with email/password.
 * Returns JWT token and user info on success.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user with password field (normally excluded)
  const user = await User.findOne({ email: email.toLowerCase() })
    .select("+password +passwordChangedAt")
    .populate("studentProfile", "rollNumber class section academicYear");

  // Generic error message (don't reveal if email exists)
  if (!user || !(await user.comparePassword(password))) {
    logger.warn(`Failed login attempt for email: ${email}`);
    throw new AppError("Invalid email or password", 401);
  }

  if (!user.isActive) {
    throw new AppError("Account deactivated. Please contact administrator.", 403);
  }

  // Update last login timestamp
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const token = generateToken(user._id, user.role);
  const userResponse = await buildUserResponse(user);

  logger.info(`User logged in: ${user.email} (${user.role})`);

  res.status(200).json({
    success: true,
    message: "Login successful",
    token,
    user: userResponse,
  });
});

// ─── GET /api/auth/me ──────────────────────────────────────────────────────────
/**
 * Returns the currently authenticated user's profile.
 */
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate("studentProfile", "rollNumber class section academicYear gender")
    .populate("assignedSubjects", "name code class");

  if (!user) {
    throw new AppError("User not found", 404);
  }

  const userResponse = await buildUserResponse(user);

  res.status(200).json({
    success: true,
    user: userResponse,
  });
});

// ─── PATCH /api/auth/change-password ─────────────────────────────────────────
/**
 * Allows authenticated user to change their own password.
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new AppError("Both current and new password are required", 400);
  }

  if (newPassword.length < 6) {
    throw new AppError("New password must be at least 6 characters", 400);
  }

  if (currentPassword === newPassword) {
    throw new AppError("New password must be different from current password", 400);
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!user) {
    throw new AppError("User not found", 404);
  }

  // Verify current password
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError("Current password is incorrect", 401);
  }

  user.password = newPassword;
  await user.save();

  // Generate new token after password change
  const token = generateToken(user._id, user.role);

  logger.info(`Password changed for user: ${user.email}`);

  res.status(200).json({
    success: true,
    message: "Password changed successfully. Please log in again.",
    token,
  });
});

// ─── POST /api/auth/logout ────────────────────────────────────────────────────
/**
 * Logout is handled client-side by discarding the JWT.
 * This endpoint provides server-side logging.
 */
const logout = asyncHandler(async (req, res) => {
  logger.info(`User logged out: ${req.user.email}`);
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});

module.exports = { login, getMe, changePassword, logout };
