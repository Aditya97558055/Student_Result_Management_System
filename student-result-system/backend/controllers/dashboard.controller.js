/**
 * controllers/dashboard.controller.js — Dashboard Statistics
 */

const User = require("../models/User");
const Student = require("../models/Student");
const Subject = require("../models/Subject");
const Result = require("../models/Result");
const { asyncHandler, AppError } = require("../middleware/errorHandler");

// ─── GET /api/dashboard/admin — Admin dashboard stats ────────────────────────
const getAdminStats = asyncHandler(async (req, res) => {
  const [
    totalStudents,
    activeStudents,
    totalTeachers,
    totalSubjects,
    totalResults,
    publishedResults,
    passedResults,
    recentResults,
    gradeDistribution,
    classWiseStats,
  ] = await Promise.all([
    Student.countDocuments(),
    Student.countDocuments({ isActive: true }),
    User.countDocuments({ role: "teacher", isActive: true }),
    Subject.countDocuments({ isActive: true }),
    Result.countDocuments(),
    Result.countDocuments({ isPublished: true }),
    Result.countDocuments({ isPassed: true, isPublished: true }),
    // Last 5 results
    Result.find()
      .populate({ path: "student", populate: { path: "user", select: "name" }, select: "rollNumber class user" })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("student examType academicYear overallPercentage overallGrade isPassed isPublished createdAt")
      .lean(),
    // Grade distribution across all published results
    Result.aggregate([
      { $match: { isPublished: true } },
      { $group: { _id: "$overallGrade", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    // Class-wise pass/fail stats
    Result.aggregate([
      { $match: { isPublished: true } },
      {
        $group: {
          _id: { class: "$class", section: "$section" },
          totalStudents: { $sum: 1 },
          passed: { $sum: { $cond: ["$isPassed", 1, 0] } },
          avgPercentage: { $avg: "$overallPercentage" },
        },
      },
      { $sort: { "_id.class": 1 } },
    ]),
  ]);

  const passPercentage = publishedResults > 0
    ? Math.round((passedResults / publishedResults) * 100)
    : 0;

  res.status(200).json({
    success: true,
    data: {
      overview: {
        totalStudents,
        activeStudents,
        totalTeachers,
        totalSubjects,
        totalResults,
        publishedResults,
        passedResults,
        passPercentage,
      },
      recentResults,
      gradeDistribution: gradeDistribution.map((g) => ({
        grade: g._id,
        count: g.count,
      })),
      classWiseStats: classWiseStats.map((c) => ({
        class: c._id.class,
        section: c._id.section,
        totalStudents: c.totalStudents,
        passed: c.passed,
        failed: c.totalStudents - c.passed,
        passRate: Math.round((c.passed / c.totalStudents) * 100),
        avgPercentage: Math.round(c.avgPercentage * 100) / 100,
      })),
    },
  });
});

// ─── GET /api/dashboard/teacher — Teacher dashboard stats ────────────────────
const getTeacherStats = asyncHandler(async (req, res) => {
  // Get teacher's subjects
  const subjects = await Subject.find({
    teacher: req.user._id,
    isActive: true,
  }).lean();

  const subjectIds = subjects.map((s) => s._id);
  const classes = [...new Set(subjects.map((s) => s.class))];

  // Results for teacher's classes
  const [totalResults, recentResults, subjectPerformance] = await Promise.all([
    Result.countDocuments({ class: { $in: classes } }),
    Result.find({ class: { $in: classes } })
      .populate({ path: "student", populate: { path: "user", select: "name" }, select: "rollNumber class user" })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("student examType class overallPercentage overallGrade isPassed isPublished createdAt")
      .lean(),
    // Per-subject average marks
    Result.aggregate([
      { $match: { class: { $in: classes } } },
      { $unwind: "$marks" },
      { $match: { "marks.subject": { $in: subjectIds } } },
      {
        $group: {
          _id: "$marks.subject",
          avgMarks: { $avg: "$marks.marksObtained" },
          avgPercentage: { $avg: "$marks.percentage" },
          passCount: { $sum: { $cond: ["$marks.isPassed", 1, 0] } },
          totalCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  // Enrich subject performance with names
  const enrichedSubjectPerformance = subjectPerformance.map((sp) => {
    const subjectInfo = subjects.find((s) => s._id.toString() === sp._id.toString());
    return {
      subject: subjectInfo?.name || "Unknown",
      code: subjectInfo?.code || "",
      avgMarks: Math.round(sp.avgMarks * 100) / 100,
      avgPercentage: Math.round(sp.avgPercentage * 100) / 100,
      passRate: sp.totalCount > 0 ? Math.round((sp.passCount / sp.totalCount) * 100) : 0,
      totalEntries: sp.totalCount,
    };
  });

  res.status(200).json({
    success: true,
    data: {
      assignedSubjects: subjects.length,
      classes,
      totalResults,
      recentResults,
      subjectPerformance: enrichedSubjectPerformance,
    },
  });
});

// ─── GET /api/dashboard/student — Student dashboard stats ────────────────────
const getStudentStats = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id }).lean();
  if (!student) throw new AppError("Student profile not found", 404);

  const results = await Result.find({
    student: student._id,
    isPublished: true,
  })
    .populate("marks.subject", "name code")
    .sort({ createdAt: -1 })
    .lean();

  if (results.length === 0) {
    return res.status(200).json({
      success: true,
      data: {
        student,
        totalExams: 0,
        bestResult: null,
        latestResult: null,
        performanceTrend: [],
        subjectWiseBest: [],
      },
    });
  }

  // Best result by percentage
  const bestResult = results.reduce((best, r) =>
    r.overallPercentage > best.overallPercentage ? r : best
  );

  // Performance trend (chronological)
  const performanceTrend = results
    .slice()
    .reverse()
    .map((r) => ({
      examType: r.examType,
      academicYear: r.academicYear,
      percentage: r.overallPercentage,
      grade: r.overallGrade,
      isPassed: r.isPassed,
    }));

  // Subject-wise best marks across all exams
  const subjectMap = {};
  results.forEach((r) => {
    r.marks.forEach((m) => {
      const key = m.subject?._id?.toString();
      if (!key) return;
      if (!subjectMap[key] || m.percentage > subjectMap[key].percentage) {
        subjectMap[key] = {
          subject: m.subject?.name,
          code: m.subject?.code,
          bestMarks: m.marksObtained,
          maxMarks: m.maxMarks,
          percentage: m.percentage,
          grade: m.grade,
        };
      }
    });
  });

  res.status(200).json({
    success: true,
    data: {
      student,
      totalExams: results.length,
      passedExams: results.filter((r) => r.isPassed).length,
      bestResult,
      latestResult: results[0],
      performanceTrend,
      subjectWiseBest: Object.values(subjectMap),
    },
  });
});

module.exports = { getAdminStats, getTeacherStats, getStudentStats };
