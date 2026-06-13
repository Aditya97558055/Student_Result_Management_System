/**
 * middleware/validate.js — Input validation using express-validator
 * Provides reusable validation chains for all routes.
 */

const { body, param, query, validationResult } = require("express-validator");

/**
 * Runs validation results and returns 400 if errors exist.
 * Use this at the END of a validation chain array.
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({
        field: e.path,
        message: e.msg,
        value: e.value,
      })),
    });
  }
  next();
};

// ─── Auth Validations ─────────────────────────────────────────────────────────
const validateLogin = [
  body("email")
    .trim()
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Invalid email format")
    .normalizeEmail(),
  body("password")
    .notEmpty().withMessage("Password is required")
    .isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  handleValidationErrors,
];

// ─── User Validations ─────────────────────────────────────────────────────────
const validateCreateUser = [
  body("name")
    .trim()
    .notEmpty().withMessage("Name is required")
    .isLength({ min: 2, max: 100 }).withMessage("Name must be 2-100 characters")
    .matches(/^[a-zA-Z\s.'-]+$/).withMessage("Name contains invalid characters"),
  body("email")
    .trim()
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Invalid email format")
    .normalizeEmail(),
  body("password")
    .notEmpty().withMessage("Password is required")
    .isLength({ min: 6 }).withMessage("Password must be at least 6 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage("Password must contain at least one uppercase letter, one lowercase letter, and one number"),
  body("role")
    .notEmpty().withMessage("Role is required")
    .isIn(["admin", "teacher", "student"]).withMessage("Role must be admin, teacher, or student"),
  handleValidationErrors,
];

const validateUpdateUser = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage("Name must be 2-100 characters")
    .matches(/^[a-zA-Z\s.'-]+$/).withMessage("Name contains invalid characters"),
  body("email")
    .optional()
    .trim()
    .isEmail().withMessage("Invalid email format")
    .normalizeEmail(),
  body("password")
    .optional()
    .isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  body("isActive")
    .optional()
    .isBoolean().withMessage("isActive must be true or false"),
  handleValidationErrors,
];

// ─── Student Validations ──────────────────────────────────────────────────────
const validateCreateStudent = [
  body("name")
    .trim()
    .notEmpty().withMessage("Student name is required")
    .isLength({ min: 2, max: 100 }).withMessage("Name must be 2-100 characters"),
  body("email")
    .trim()
    .notEmpty().withMessage("Email is required")
    .isEmail().withMessage("Invalid email format")
    .normalizeEmail(),
  body("password")
    .notEmpty().withMessage("Password is required")
    .isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  body("rollNumber")
    .trim()
    .notEmpty().withMessage("Roll number is required")
    .matches(/^[A-Za-z0-9-]+$/).withMessage("Roll number can only contain letters, numbers, hyphens"),
  body("class")
    .trim()
    .notEmpty().withMessage("Class is required"),
  body("section")
    .optional()
    .trim()
    .isLength({ max: 5 }).withMessage("Section too long"),
  body("academicYear")
    .trim()
    .notEmpty().withMessage("Academic year is required")
    .matches(/^\d{4}-\d{4}$/).withMessage("Academic year must be in YYYY-YYYY format"),
  body("gender")
    .optional()
    .isIn(["Male", "Female", "Other"]).withMessage("Invalid gender"),
  body("dateOfBirth")
    .optional()
    .isISO8601().withMessage("Invalid date format"),
  handleValidationErrors,
];

// ─── Subject Validations ──────────────────────────────────────────────────────
const validateCreateSubject = [
  body("name")
    .trim()
    .notEmpty().withMessage("Subject name is required")
    .isLength({ min: 2, max: 100 }).withMessage("Name must be 2-100 characters"),
  body("code")
    .trim()
    .notEmpty().withMessage("Subject code is required")
    .matches(/^[A-Za-z0-9-_]+$/).withMessage("Code can only contain letters, numbers, hyphens, underscores")
    .isLength({ max: 20 }).withMessage("Code too long"),
  body("class")
    .trim()
    .notEmpty().withMessage("Class is required"),
  body("maxMarks")
    .notEmpty().withMessage("Max marks is required")
    .isInt({ min: 1, max: 1000 }).withMessage("Max marks must be between 1 and 1000"),
  body("passMarks")
    .optional()
    .isInt({ min: 1 }).withMessage("Pass marks must be positive"),
  handleValidationErrors,
];

// ─── Result Validations ───────────────────────────────────────────────────────
const validateCreateResult = [
  body("studentId")
    .notEmpty().withMessage("Student ID is required")
    .isMongoId().withMessage("Invalid student ID"),
  body("examType")
    .notEmpty().withMessage("Exam type is required")
    .isIn(["Unit Test 1", "Unit Test 2", "Mid-Term", "Pre-Final", "Final", "Annual"])
    .withMessage("Invalid exam type"),
  body("academicYear")
    .notEmpty().withMessage("Academic year is required")
    .matches(/^\d{4}-\d{4}$/).withMessage("Academic year must be in YYYY-YYYY format"),
  body("marks")
    .isArray({ min: 1 }).withMessage("At least one subject mark is required"),
  body("marks.*.subjectId")
    .notEmpty().withMessage("Subject ID is required for each mark")
    .isMongoId().withMessage("Invalid subject ID"),
  body("marks.*.marksObtained")
    .notEmpty().withMessage("Marks obtained is required")
    .isFloat({ min: 0 }).withMessage("Marks cannot be negative"),
  body("marks.*.remarks")
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage("Remarks too long"),
  handleValidationErrors,
];

// ─── Param Validations ────────────────────────────────────────────────────────
const validateMongoId = (paramName = "id") => [
  param(paramName)
    .isMongoId().withMessage(`Invalid ${paramName} format`),
  handleValidationErrors,
];

// ─── Pagination Validations ───────────────────────────────────────────────────
const validatePagination = [
  query("page")
    .optional()
    .isInt({ min: 1 }).withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100"),
  handleValidationErrors,
];

module.exports = {
  validateLogin,
  validateCreateUser,
  validateUpdateUser,
  validateCreateStudent,
  validateCreateSubject,
  validateCreateResult,
  validateMongoId,
  validatePagination,
  handleValidationErrors,
};
