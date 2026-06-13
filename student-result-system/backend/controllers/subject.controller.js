/**
 * controllers/subject.controller.js — Subject CRUD Controller
 */

const Subject = require("../models/Subject");
const User = require("../models/User");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const logger = require("../utils/logger");

// ─── GET /api/subjects ────────────────────────────────────────────────────────
const getAllSubjects = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    class: className,
    teacher,
    search = "",
  } = req.query;

  const filter = { isActive: true };
  if (className) filter.class = className;
  if (teacher) filter.teacher = teacher;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { code: { $regex: search, $options: "i" } },
    ];
  }

  // If teacher role, only show their subjects
  if (req.user.role === "teacher") {
    filter.teacher = req.user._id;
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [subjects, total] = await Promise.all([
    Subject.find(filter)
      .populate("teacher", "name email")
      .sort({ class: 1, name: 1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    Subject.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: subjects,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit)),
    },
  });
});

// ─── GET /api/subjects/:id ────────────────────────────────────────────────────
const getSubjectById = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id)
    .populate("teacher", "name email")
    .lean();

  if (!subject) throw new AppError("Subject not found", 404);

  res.status(200).json({ success: true, data: subject });
});

// ─── POST /api/subjects ───────────────────────────────────────────────────────
const createSubject = asyncHandler(async (req, res) => {
  const { name, code, class: className, maxMarks, passMarks, teacher, description } = req.body;

  // Check duplicate code
  const existing = await Subject.findOne({ code: code.toUpperCase() });
  if (existing) throw new AppError(`Subject code '${code}' already exists`, 409);

  // Verify teacher exists and has teacher role (if provided)
  if (teacher) {
    const teacherUser = await User.findOne({ _id: teacher, role: "teacher" });
    if (!teacherUser) throw new AppError("Teacher not found or user is not a teacher", 404);

    // Add subject to teacher's assignedSubjects
    if (!teacherUser.assignedSubjects.includes(teacher)) {
      teacherUser.assignedSubjects.push(undefined); // will be updated after create
    }
  }

  const subject = await Subject.create({
    name,
    code: code.toUpperCase(),
    class: className,
    maxMarks,
    passMarks,
    teacher: teacher || null,
    description,
  });

  // Update teacher's assigned subjects
  if (teacher) {
    await User.findByIdAndUpdate(teacher, {
      $addToSet: { assignedSubjects: subject._id },
    });
  }

  logger.info(`Subject created: ${subject.code} by admin ${req.user._id}`);

  const populated = await Subject.findById(subject._id).populate("teacher", "name email").lean();

  res.status(201).json({
    success: true,
    message: "Subject created successfully",
    data: populated,
  });
});

// ─── PUT /api/subjects/:id ────────────────────────────────────────────────────
const updateSubject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, class: className, maxMarks, passMarks, teacher, description, isActive } = req.body;

  const subject = await Subject.findById(id);
  if (!subject) throw new AppError("Subject not found", 404);

  const oldTeacherId = subject.teacher?.toString();
  const newTeacherId = teacher?.toString();

  // If teacher assignment changes, update both old and new teacher's assignedSubjects
  if (teacher !== undefined && oldTeacherId !== newTeacherId) {
    // Remove from old teacher
    if (oldTeacherId) {
      await User.findByIdAndUpdate(oldTeacherId, {
        $pull: { assignedSubjects: subject._id },
      });
    }
    // Add to new teacher
    if (newTeacherId) {
      const newTeacher = await User.findOne({ _id: newTeacherId, role: "teacher" });
      if (!newTeacher) throw new AppError("Teacher not found", 404);
      await User.findByIdAndUpdate(newTeacherId, {
        $addToSet: { assignedSubjects: subject._id },
      });
    }
    subject.teacher = newTeacherId || null;
  }

  if (name) subject.name = name;
  if (className) subject.class = className;
  if (maxMarks) subject.maxMarks = maxMarks;
  if (passMarks !== undefined) subject.passMarks = passMarks;
  if (description !== undefined) subject.description = description;
  if (isActive !== undefined) subject.isActive = isActive;

  await subject.save();
  logger.info(`Subject ${id} updated by admin ${req.user._id}`);

  const updated = await Subject.findById(id).populate("teacher", "name email").lean();

  res.status(200).json({
    success: true,
    message: "Subject updated successfully",
    data: updated,
  });
});

// ─── DELETE /api/subjects/:id (soft delete) ───────────────────────────────────
const deleteSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) throw new AppError("Subject not found", 404);

  subject.isActive = false;
  await subject.save();

  // Remove from teacher's assigned list
  if (subject.teacher) {
    await User.findByIdAndUpdate(subject.teacher, {
      $pull: { assignedSubjects: subject._id },
    });
  }

  logger.info(`Subject ${req.params.id} deactivated by admin ${req.user._id}`);

  res.status(200).json({ success: true, message: "Subject deactivated successfully" });
});

// ─── GET /api/subjects/by-class/:class ───────────────────────────────────────
const getSubjectsByClass = asyncHandler(async (req, res) => {
  const subjects = await Subject.find({
    class: req.params.class,
    isActive: true,
  })
    .populate("teacher", "name email")
    .sort({ name: 1 })
    .lean();

  res.status(200).json({ success: true, data: subjects });
});

module.exports = {
  getAllSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
  getSubjectsByClass,
};
