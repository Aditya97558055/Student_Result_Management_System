/**
 * controllers/user.controller.js — User Management Controller
 * Admin manages teacher accounts and all user accounts.
 */

const User = require("../models/User");
const Student = require("../models/Student");
const Subject = require("../models/Subject");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const logger = require("../utils/logger");

// ─── GET /api/users — All users (Admin) ──────────────────────────────────────
const getAllUsers = asyncHandler(async (req, res) => {
  const { role, search, page = 1, limit = 10, isActive } = req.query;

  const filter = {};
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive === "true";
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [users, total] = await Promise.all([
    User.find(filter)
      .populate("assignedSubjects", "name code class")
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: users,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit)),
    },
  });
});

// ─── GET /api/users/teachers — All teachers (Admin/Teacher view) ──────────────
const getAllTeachers = asyncHandler(async (req, res) => {
  const teachers = await User.find({ role: "teacher", isActive: true })
    .populate("assignedSubjects", "name code class")
    .select("-password")
    .sort({ name: 1 })
    .lean();

  res.status(200).json({ success: true, data: teachers });
});

// ─── GET /api/users/:id ────────────────────────────────────────────────────────
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .populate("assignedSubjects", "name code class maxMarks")
    .select("-password")
    .lean();

  if (!user) throw new AppError("User not found", 404);

  res.status(200).json({ success: true, data: user });
});

// ─── POST /api/users — Create teacher or admin (Admin only) ──────────────────
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  // Prevent creating student via this endpoint (use /api/students instead)
  if (role === "student") {
    throw new AppError("Use /api/students endpoint to create student accounts", 400);
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new AppError("A user with this email already exists", 409);

  const user = await User.create({ name, email, password, role });

  logger.info(`User created: ${user.email} (${user.role}) by admin ${req.user._id}`);

  res.status(201).json({
    success: true,
    message: "User created successfully",
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
    },
  });
});

// ─── PUT /api/users/:id — Update user (Admin) ────────────────────────────────
const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, password, isActive, assignedSubjects } = req.body;

  const user = await User.findById(id);
  if (!user) throw new AppError("User not found", 404);

  // Prevent admin from deactivating their own account
  if (id === req.user._id.toString() && isActive === false) {
    throw new AppError("You cannot deactivate your own account", 400);
  }

  if (name) user.name = name;
  if (email && email !== user.email) {
    const existing = await User.findOne({ email: email.toLowerCase(), _id: { $ne: id } });
    if (existing) throw new AppError("Email already in use", 409);
    user.email = email.toLowerCase();
  }
  if (password) user.password = password;
  if (isActive !== undefined) user.isActive = isActive;

  // Update assigned subjects for teachers
  if (user.role === "teacher" && assignedSubjects) {
    // Validate all subject IDs
    const subjects = await Subject.find({ _id: { $in: assignedSubjects } });
    if (subjects.length !== assignedSubjects.length) {
      throw new AppError("One or more subject IDs are invalid", 400);
    }

    // Update old subjects to remove teacher
    await Subject.updateMany(
      { teacher: user._id, _id: { $nin: assignedSubjects } },
      { $set: { teacher: null } }
    );

    // Update new subjects to set teacher
    await Subject.updateMany(
      { _id: { $in: assignedSubjects } },
      { $set: { teacher: user._id } }
    );

    user.assignedSubjects = assignedSubjects;
  }

  await user.save();
  logger.info(`User ${id} updated by admin ${req.user._id}`);

  const updated = await User.findById(id)
    .populate("assignedSubjects", "name code class")
    .select("-password")
    .lean();

  res.status(200).json({
    success: true,
    message: "User updated successfully",
    data: updated,
  });
});

// ─── DELETE /api/users/:id — Soft delete (Admin) ─────────────────────────────
const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (id === req.user._id.toString()) {
    throw new AppError("You cannot delete your own account", 400);
  }

  const user = await User.findById(id);
  if (!user) throw new AppError("User not found", 404);

  user.isActive = false;
  await user.save();

  // Also deactivate student profile if applicable
  if (user.role === "student" && user.studentProfile) {
    await Student.findByIdAndUpdate(user.studentProfile, { isActive: false });
  }

  logger.info(`User ${id} deactivated by admin ${req.user._id}`);

  res.status(200).json({ success: true, message: "User deactivated successfully" });
});

// ─── PATCH /api/users/:id/assign-subjects — Assign subjects to teacher ────────
const assignSubjectsToTeacher = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { subjectIds } = req.body;

  if (!Array.isArray(subjectIds)) {
    throw new AppError("subjectIds must be an array", 400);
  }

  const teacher = await User.findOne({ _id: id, role: "teacher" });
  if (!teacher) throw new AppError("Teacher not found", 404);

  const subjects = await Subject.find({ _id: { $in: subjectIds } });
  if (subjects.length !== subjectIds.length) {
    throw new AppError("One or more subject IDs are invalid", 400);
  }

  // Update subjects to assign this teacher
  await Subject.updateMany({ _id: { $in: subjectIds } }, { $set: { teacher: teacher._id } });

  teacher.assignedSubjects = [...new Set([...teacher.assignedSubjects.map(String), ...subjectIds])];
  await teacher.save();

  logger.info(`Assigned ${subjectIds.length} subjects to teacher ${id}`);

  res.status(200).json({
    success: true,
    message: `${subjectIds.length} subject(s) assigned to teacher successfully`,
    data: { assignedSubjects: teacher.assignedSubjects },
  });
});

module.exports = {
  getAllUsers,
  getAllTeachers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  assignSubjectsToTeacher,
};
