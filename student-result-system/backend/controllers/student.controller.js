/**
 * controllers/student.controller.js — Student CRUD Controller
 * Admin can create/read/update/delete students.
 * Creates both User account and Student profile atomically.
 */

const mongoose = require("mongoose");
const User = require("../models/User");
const Student = require("../models/Student");
const Result = require("../models/Result");
const logger = require("../utils/logger");
const { asyncHandler, AppError } = require("../middleware/errorHandler");

// ─── GET /api/students — List all students (Admin/Teacher) ────────────────────
const getAllStudents = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search = "",
    class: className,
    section,
    academicYear,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = req.query;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  // Build Student filter
  const studentFilter = { isActive: true };
  if (className) studentFilter.class = className;
  if (section) studentFilter.section = section.toUpperCase();
  if (academicYear) studentFilter.academicYear = academicYear;

  // Build User filter for name/email search
  const userFilter = { role: "student", isActive: true };
  if (search) {
    userFilter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  // First, get matching user IDs if there's a search term
  let userIds = null;
  if (search) {
    const matchingUsers = await User.find(userFilter).select("_id");
    userIds = matchingUsers.map((u) => u._id);
    if (userIds.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
        pagination: { total: 0, page: parseInt(page), limit: parseInt(limit), totalPages: 0 },
      });
    }
    studentFilter.user = { $in: userIds };
  }

  // Also search by rollNumber
  if (search) {
    studentFilter.$or = [
      { user: { $in: userIds || [] } },
      { rollNumber: { $regex: search, $options: "i" } },
    ];
    delete studentFilter.user;
  }

  const sortOptions = {};
  sortOptions[sortBy === "name" ? "user" : sortBy] = sortOrder === "asc" ? 1 : -1;

  const [students, total] = await Promise.all([
    Student.find(studentFilter)
      .populate("user", "name email isActive lastLogin createdAt")
      .sort({ createdAt: sortOrder === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    Student.countDocuments(studentFilter),
  ]);

  res.status(200).json({
    success: true,
    data: students,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit)),
    },
  });
});

// ─── GET /api/students/:id — Get single student ───────────────────────────────
const getStudentById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Allow student to view only their own profile
  if (req.user.role === "student") {
    const studentProfile = await Student.findOne({ user: req.user._id });
    if (!studentProfile || studentProfile._id.toString() !== id) {
      throw new AppError("Access denied. You can only view your own profile.", 403);
    }
  }

  const student = await Student.findById(id)
    .populate("user", "name email isActive lastLogin createdAt")
    .lean();

  if (!student) {
    throw new AppError("Student not found", 404);
  }

  res.status(200).json({ success: true, data: student });
});

// ─── POST /api/students — Create student (Admin only) ────────────────────────
const createStudent = asyncHandler(async (req, res) => {
  const {
    name, email, password, rollNumber, class: className,
    section = "A", academicYear, gender, dateOfBirth,
    guardianName, guardianContact, address,
  } = req.body;

  // Check for duplicate email
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new AppError("A user with this email already exists", 409);
  }

  // Check for duplicate roll number
  const existingRoll = await Student.findOne({ rollNumber: rollNumber.toUpperCase() });
  if (existingRoll) {
    throw new AppError(`Roll number '${rollNumber}' is already assigned`, 409);
  }

  // Use a session for atomic creation of User + Student
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Create User account
    const [user] = await User.create(
      [{ name, email, password, role: "student" }],
      { session }
    );

    // Create Student profile
    const [student] = await Student.create(
      [{
        user: user._id,
        rollNumber: rollNumber.toUpperCase(),
        class: className,
        section: section.toUpperCase(),
        academicYear,
        gender,
        dateOfBirth: dateOfBirth || null,
        guardianName,
        guardianContact,
        address,
      }],
      { session }
    );

    // Link student profile back to user
    user.studentProfile = student._id;
    await user.save({ session });

    await session.commitTransaction();

    logger.info(`Student created: ${rollNumber} by admin ${req.user._id}`);

    const populated = await Student.findById(student._id)
      .populate("user", "name email isActive createdAt")
      .lean();

    res.status(201).json({
      success: true,
      message: "Student created successfully",
      data: populated,
    });
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
});

// ─── PUT /api/students/:id — Update student (Admin only) ─────────────────────
const updateStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    name, email, class: className, section, academicYear,
    gender, dateOfBirth, guardianName, guardianContact, address, isActive,
  } = req.body;

  const student = await Student.findById(id).populate("user");
  if (!student) {
    throw new AppError("Student not found", 404);
  }

  // Update User account fields
  if (name) student.user.name = name;
  if (email && email !== student.user.email) {
    const existingUser = await User.findOne({ email: email.toLowerCase(), _id: { $ne: student.user._id } });
    if (existingUser) throw new AppError("Email already in use", 409);
    student.user.email = email.toLowerCase();
  }
  if (isActive !== undefined) {
    student.user.isActive = isActive;
    student.isActive = isActive;
  }
  await student.user.save();

  // Update Student profile fields
  if (className) student.class = className;
  if (section) student.section = section.toUpperCase();
  if (academicYear) student.academicYear = academicYear;
  if (gender) student.gender = gender;
  if (dateOfBirth !== undefined) student.dateOfBirth = dateOfBirth;
  if (guardianName !== undefined) student.guardianName = guardianName;
  if (guardianContact !== undefined) student.guardianContact = guardianContact;
  if (address !== undefined) student.address = address;

  await student.save();

  logger.info(`Student ${id} updated by admin ${req.user._id}`);

  const updated = await Student.findById(id)
    .populate("user", "name email isActive createdAt lastLogin")
    .lean();

  res.status(200).json({
    success: true,
    message: "Student updated successfully",
    data: updated,
  });
});

// ─── DELETE /api/students/:id — Soft-delete student (Admin only) ──────────────
const deleteStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const student = await Student.findById(id).populate("user");
  if (!student) {
    throw new AppError("Student not found", 404);
  }

  // Soft delete (deactivate) rather than hard delete
  student.isActive = false;
  student.user.isActive = false;
  await Promise.all([student.save(), student.user.save()]);

  logger.info(`Student ${id} deactivated by admin ${req.user._id}`);

  res.status(200).json({
    success: true,
    message: "Student deactivated successfully",
  });
});

// ─── GET /api/students/me — Student's own profile ────────────────────────────
const getMyProfile = asyncHandler(async (req, res) => {
  if (req.user.role !== "student") {
    throw new AppError("This endpoint is for students only", 403);
  }

  const student = await Student.findOne({ user: req.user._id })
    .populate("user", "name email lastLogin createdAt")
    .lean();

  if (!student) {
    throw new AppError("Student profile not found", 404);
  }

  res.status(200).json({ success: true, data: student });
});

// ─── GET /api/students/classes — Get distinct class list ─────────────────────
const getClasses = asyncHandler(async (req, res) => {
  const classes = await Student.distinct("class", { isActive: true });
  res.status(200).json({ success: true, data: classes.sort() });
});

module.exports = {
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  getMyProfile,
  getClasses,
};
