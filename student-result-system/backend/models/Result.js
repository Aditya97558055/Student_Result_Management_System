/**
 * models/Result.js — Result model
 * Stores student marks per subject for a given exam/term.
 * Includes auto-calculated grade, percentage, and pass/fail status.
 *
 * Grade Logic:
 *   90-100% → A+ (Outstanding)
 *   80-89%  → A  (Excellent)
 *   70-79%  → B+ (Very Good)
 *   60-69%  → B  (Good)
 *   50-59%  → C  (Average)
 *   35-49%  → D  (Pass)
 *   <35%    → F  (Fail)
 */

const mongoose = require("mongoose");

// ─── Sub-schema: Individual subject mark ─────────────────────────────────────
const markSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
      required: [true, "Subject reference is required"],
    },
    marksObtained: {
      type: Number,
      required: [true, "Marks obtained is required"],
      min: [0, "Marks cannot be negative"],
    },
    maxMarks: {
      type: Number,
      required: true,
      min: [1, "Max marks must be at least 1"],
    },
    passMarks: {
      type: Number,
      required: true,
    },
    // Computed fields (stored for performance)
    percentage: {
      type: Number,
      default: 0,
    },
    grade: {
      type: String,
      enum: ["A+", "A", "B+", "B", "C", "D", "F"],
      default: "F",
    },
    isPassed: {
      type: Boolean,
      default: false,
    },
    // Optional: teacher remarks for this subject
    remarks: {
      type: String,
      trim: true,
      maxlength: [200, "Remarks too long"],
      default: "",
    },
  },
  { _id: true }
);

// ─── Main Result Schema ───────────────────────────────────────────────────────
const resultSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Student reference is required"],
    },
    // Exam type (e.g., "Mid-Term", "Final", "Unit Test 1")
    examType: {
      type: String,
      required: [true, "Exam type is required"],
      trim: true,
      enum: {
        values: ["Unit Test 1", "Unit Test 2", "Mid-Term", "Pre-Final", "Final", "Annual"],
        message: "Invalid exam type",
      },
    },
    academicYear: {
      type: String,
      required: [true, "Academic year is required"],
      match: [/^\d{4}-\d{4}$/, "Academic year must be in format YYYY-YYYY"],
    },
    class: {
      type: String,
      required: true,
      trim: true,
    },
    section: {
      type: String,
      trim: true,
      uppercase: true,
    },
    // Array of individual subject marks
    marks: {
      type: [markSchema],
      validate: {
        validator: function (val) {
          return val.length > 0;
        },
        message: "Result must have at least one subject mark",
      },
    },
    // ── Aggregate computed fields ─────────────────────────────────────────────
    totalMarksObtained: {
      type: Number,
      default: 0,
    },
    totalMaxMarks: {
      type: Number,
      default: 0,
    },
    overallPercentage: {
      type: Number,
      default: 0,
    },
    overallGrade: {
      type: String,
      enum: ["A+", "A", "B+", "B", "C", "D", "F"],
      default: "F",
    },
    isPassed: {
      type: Boolean,
      default: false,
    },
    rank: {
      type: Number,
      default: null,
    },
    // Teacher who entered/last updated this result
    enteredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isPublished: {
      type: Boolean,
      default: false, // Admin publishes results after review
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Compound Index: One result per student per exam per year ─────────────────
resultSchema.index(
  { student: 1, examType: 1, academicYear: 1 },
  { unique: true, name: "unique_student_exam_year" }
);
resultSchema.index({ class: 1, section: 1, examType: 1 });
resultSchema.index({ isPublished: 1 });

// ─── Grade Calculation Utility ────────────────────────────────────────────────
const calculateGrade = (percentage) => {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B+";
  if (percentage >= 60) return "B";
  if (percentage >= 50) return "C";
  if (percentage >= 35) return "D";
  return "F";
};

// ─── Pre-save Hook: Compute all derived fields ────────────────────────────────
resultSchema.pre("save", function (next) {
  let totalObtained = 0;
  let totalMax = 0;
  let allPassed = true;

  this.marks.forEach((mark) => {
    // Validate marks don't exceed max
    if (mark.marksObtained > mark.maxMarks) {
      return next(
        new Error(
          `Marks obtained (${mark.marksObtained}) cannot exceed max marks (${mark.maxMarks})`
        )
      );
    }

    // Per-subject calculations
    mark.percentage = parseFloat(((mark.marksObtained / mark.maxMarks) * 100).toFixed(2));
    mark.grade = calculateGrade(mark.percentage);
    mark.isPassed = mark.marksObtained >= mark.passMarks;

    if (!mark.isPassed) allPassed = false;

    totalObtained += mark.marksObtained;
    totalMax += mark.maxMarks;
  });

  // Aggregate calculations
  this.totalMarksObtained = totalObtained;
  this.totalMaxMarks = totalMax;
  this.overallPercentage = totalMax > 0
    ? parseFloat(((totalObtained / totalMax) * 100).toFixed(2))
    : 0;
  this.overallGrade = calculateGrade(this.overallPercentage);
  // Student passes only if they pass ALL subjects
  this.isPassed = allPassed && this.overallPercentage >= 35;

  next();
});

// ─── Static Method: Calculate grade (reusable) ───────────────────────────────
resultSchema.statics.calculateGrade = calculateGrade;

// ─── Virtual: Result summary ──────────────────────────────────────────────────
resultSchema.virtual("summary").get(function () {
  return {
    examType: this.examType,
    totalMarksObtained: this.totalMarksObtained,
    totalMaxMarks: this.totalMaxMarks,
    overallPercentage: this.overallPercentage,
    overallGrade: this.overallGrade,
    isPassed: this.isPassed,
  };
});

const Result = mongoose.model("Result", resultSchema);

module.exports = Result;
module.exports.calculateGrade = calculateGrade;
