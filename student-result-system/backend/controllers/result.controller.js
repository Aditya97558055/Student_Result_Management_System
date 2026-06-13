/**
 * controllers/result.controller.js — Result Controller
 * Handles entering marks, viewing results, and publishing.
 */

const Result = require("../models/Result");
const Student = require("../models/Student");
const Subject = require("../models/Subject");
const User = require("../models/User");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const logger = require("../utils/logger");

// ─── POST /api/results — Enter result (Teacher/Admin) ────────────────────────
const createResult = asyncHandler(async (req, res) => {
  const { studentId, examType, academicYear, marks } = req.body;

  // Verify student exists
  const student = await Student.findById(studentId).populate("user", "name");
  if (!student) throw new AppError("Student not found", 404);

  // Check for duplicate (unique constraint: student + examType + academicYear)
  const existing = await Result.findOne({
    student: studentId,
    examType,
    academicYear,
  });
  if (existing) {
    throw new AppError(
      `Result for ${student.user.name} in ${examType} (${academicYear}) already exists. Use update to modify.`,
      409
    );
  }

  // Validate and enrich marks with subject data
  const enrichedMarks = await Promise.all(
    marks.map(async (markEntry) => {
      const subject = await Subject.findById(markEntry.subjectId);
      if (!subject) {
        throw new AppError(`Subject with ID ${markEntry.subjectId} not found`, 404);
      }

      // Check teacher is assigned to this subject (if teacher role)
      if (req.user.role === "teacher") {
        if (!subject.teacher || subject.teacher.toString() !== req.user._id.toString()) {
          throw new AppError(
            `You are not assigned to subject '${subject.name}'. Cannot enter marks.`,
            403
          );
        }
      }

      // Validate marks don't exceed max
      if (markEntry.marksObtained > subject.maxMarks) {
        throw new AppError(
          `Marks for '${subject.name}' (${markEntry.marksObtained}) cannot exceed max marks (${subject.maxMarks})`,
          400
        );
      }

      return {
        subject: subject._id,
        marksObtained: markEntry.marksObtained,
        maxMarks: subject.maxMarks,
        passMarks: subject.passMarks,
        remarks: markEntry.remarks || "",
      };
    })
  );

  const result = await Result.create({
    student: studentId,
    examType,
    academicYear,
    class: student.class,
    section: student.section,
    marks: enrichedMarks,
    enteredBy: req.user._id,
  });

  logger.info(`Result created for student ${studentId}, exam: ${examType} by ${req.user._id}`);

  const populated = await Result.findById(result._id)
    .populate("student", "rollNumber class section")
    .populate("marks.subject", "name code")
    .populate("enteredBy", "name role")
    .lean();

  res.status(201).json({
    success: true,
    message: "Result entered successfully",
    data: populated,
  });
});

// ─── PUT /api/results/:id — Update result (Teacher/Admin) ────────────────────
const updateResult = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { marks, examType, academicYear } = req.body;

  const result = await Result.findById(id).populate("marks.subject", "name maxMarks passMarks");
  if (!result) throw new AppError("Result not found", 404);

  // Published results can only be modified by admin
  if (result.isPublished && req.user.role !== "admin") {
    throw new AppError("Published results can only be modified by administrators", 403);
  }

  if (marks) {
    const enrichedMarks = await Promise.all(
      marks.map(async (markEntry) => {
        const subject = await Subject.findById(markEntry.subjectId);
        if (!subject) throw new AppError(`Subject ${markEntry.subjectId} not found`, 404);

        if (req.user.role === "teacher") {
          if (!subject.teacher || subject.teacher.toString() !== req.user._id.toString()) {
            throw new AppError(`Not authorized to modify marks for '${subject.name}'`, 403);
          }
        }

        if (markEntry.marksObtained > subject.maxMarks) {
          throw new AppError(
            `Marks for '${subject.name}' (${markEntry.marksObtained}) cannot exceed max marks (${subject.maxMarks})`,
            400
          );
        }

        return {
          subject: subject._id,
          marksObtained: markEntry.marksObtained,
          maxMarks: subject.maxMarks,
          passMarks: subject.passMarks,
          remarks: markEntry.remarks || "",
        };
      })
    );

    result.marks = enrichedMarks;
  }

  result.enteredBy = req.user._id;
  await result.save(); // Pre-save hook recalculates grades

  logger.info(`Result ${id} updated by ${req.user._id}`);

  const populated = await Result.findById(id)
    .populate("student", "rollNumber class section")
    .populate("marks.subject", "name code")
    .populate("enteredBy", "name role")
    .lean();

  res.status(200).json({
    success: true,
    message: "Result updated successfully",
    data: populated,
  });
});

// ─── GET /api/results — All results (Admin/Teacher filtered) ─────────────────
const getAllResults = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    examType,
    academicYear,
    class: className,
    section,
    search,
    isPublished,
  } = req.query;

  const filter = {};
  if (examType) filter.examType = examType;
  if (academicYear) filter.academicYear = academicYear;
  if (className) filter.class = className;
  if (section) filter.section = section.toUpperCase();
  if (isPublished !== undefined) filter.isPublished = isPublished === "true";

  // Teachers can only see results for their subjects (filter by their classes)
  if (req.user.role === "teacher") {
    const teacherSubjects = await Subject.find({ teacher: req.user._id }).select("class").lean();
    const teacherClasses = [...new Set(teacherSubjects.map((s) => s.class))];
    filter.class = { $in: teacherClasses };
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  let query = Result.find(filter)
    .populate({
      path: "student",
      populate: { path: "user", select: "name email" },
      select: "rollNumber class section user",
    })
    .populate("marks.subject", "name code")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  const [results, total] = await Promise.all([
    query.lean(),
    Result.countDocuments(filter),
  ]);

  // Filter by student name/roll if search provided
  let filteredResults = results;
  if (search) {
    const searchLower = search.toLowerCase();
    filteredResults = results.filter((r) => {
      const studentName = r.student?.user?.name?.toLowerCase() || "";
      const rollNumber = r.student?.rollNumber?.toLowerCase() || "";
      return studentName.includes(searchLower) || rollNumber.includes(searchLower);
    });
  }

  res.status(200).json({
    success: true,
    data: filteredResults,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit)),
    },
  });
});

// ─── GET /api/results/student/:studentId — Student's all results ──────────────
const getResultsByStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const { academicYear, examType } = req.query;

  // Students can only view their own results
  if (req.user.role === "student") {
    const profile = await Student.findOne({ user: req.user._id });
    if (!profile || profile._id.toString() !== studentId) {
      throw new AppError("Access denied. You can only view your own results.", 403);
    }
  }

  const filter = {
    student: studentId,
    isPublished: req.user.role === "student" ? true : undefined,
  };
  if (filter.isPublished === undefined) delete filter.isPublished;
  if (academicYear) filter.academicYear = academicYear;
  if (examType) filter.examType = examType;

  const results = await Result.find(filter)
    .populate("marks.subject", "name code maxMarks passMarks")
    .populate("enteredBy", "name role")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: results });
});

// ─── GET /api/results/:id — Single result ─────────────────────────────────────
const getResultById = asyncHandler(async (req, res) => {
  const result = await Result.findById(req.params.id)
    .populate({
      path: "student",
      populate: { path: "user", select: "name email" },
    })
    .populate("marks.subject", "name code maxMarks passMarks")
    .populate("enteredBy", "name role")
    .lean();

  if (!result) throw new AppError("Result not found", 404);

  // Students can only view published results
  if (req.user.role === "student" && !result.isPublished) {
    throw new AppError("This result has not been published yet.", 403);
  }

  // Students can only view their own results
  if (req.user.role === "student") {
    const profile = await Student.findOne({ user: req.user._id });
    if (!profile || result.student._id.toString() !== profile._id.toString()) {
      throw new AppError("Access denied.", 403);
    }
  }

  res.status(200).json({ success: true, data: result });
});

// ─── PATCH /api/results/:id/publish — Publish result (Admin only) ─────────────
const publishResult = asyncHandler(async (req, res) => {
  const result = await Result.findById(req.params.id);
  if (!result) throw new AppError("Result not found", 404);

  if (result.isPublished) {
    throw new AppError("Result is already published", 400);
  }

  result.isPublished = true;
  result.publishedAt = new Date();
  await result.save();

  logger.info(`Result ${req.params.id} published by admin ${req.user._id}`);

  res.status(200).json({
    success: true,
    message: "Result published successfully",
    data: { isPublished: true, publishedAt: result.publishedAt },
  });
});

// ─── PATCH /api/results/publish-bulk — Bulk publish (Admin only) ──────────────
const bulkPublishResults = asyncHandler(async (req, res) => {
  const { class: className, examType, academicYear } = req.body;

  if (!examType || !academicYear) {
    throw new AppError("examType and academicYear are required for bulk publish", 400);
  }

  const filter = { examType, academicYear, isPublished: false };
  if (className) filter.class = className;

  const result = await Result.updateMany(filter, {
    $set: { isPublished: true, publishedAt: new Date() },
  });

  logger.info(`Bulk published ${result.modifiedCount} results by admin ${req.user._id}`);

  res.status(200).json({
    success: true,
    message: `${result.modifiedCount} result(s) published successfully`,
    count: result.modifiedCount,
  });
});

// ─── DELETE /api/results/:id — Delete result (Admin only) ────────────────────
const deleteResult = asyncHandler(async (req, res) => {
  const result = await Result.findById(req.params.id);
  if (!result) throw new AppError("Result not found", 404);

  await result.deleteOne();
  logger.info(`Result ${req.params.id} deleted by admin ${req.user._id}`);

  res.status(200).json({ success: true, message: "Result deleted successfully" });
});

// ─── GET /api/results/my-results — Student's own results ─────────────────────
const getMyResults = asyncHandler(async (req, res) => {
  if (req.user.role !== "student") {
    throw new AppError("This endpoint is for students only", 403);
  }

  const student = await Student.findOne({ user: req.user._id });
  if (!student) throw new AppError("Student profile not found", 404);

  const results = await Result.find({
    student: student._id,
    isPublished: true,
  })
    .populate("marks.subject", "name code maxMarks passMarks")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: results });
});

module.exports = {
  createResult,
  updateResult,
  getAllResults,
  getResultsByStudent,
  getResultById,
  publishResult,
  bulkPublishResults,
  deleteResult,
  getMyResults,
};
