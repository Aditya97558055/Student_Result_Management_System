/**
 * models/Subject.js — Subject model
 * Represents an academic subject with max marks, assigned class, and teacher.
 */

const mongoose = require("mongoose");

const subjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Subject name is required"],
      trim: true,
      minlength: [2, "Subject name must be at least 2 characters"],
      maxlength: [100, "Subject name too long"],
    },
    code: {
      type: String,
      required: [true, "Subject code is required"],
      unique: true,
      trim: true,
      uppercase: true,
      match: [/^[A-Z0-9-_]+$/, "Subject code can only contain letters, numbers, hyphens, underscores"],
      maxlength: [20, "Subject code too long"],
    },
    // The class this subject is for
    class: {
      type: String,
      required: [true, "Class is required"],
      trim: true,
    },
    // Maximum marks for this subject
    maxMarks: {
      type: Number,
      required: [true, "Maximum marks required"],
      min: [1, "Max marks must be at least 1"],
      max: [1000, "Max marks cannot exceed 1000"],
      default: 100,
    },
    // Pass marks (auto-set to 35% of maxMarks if not specified)
    passMarks: {
      type: Number,
      min: [1, "Pass marks must be positive"],
    },
    // Assigned teacher (User with role=teacher)
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description too long"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────
// code index auto-created by unique:true in schema
subjectSchema.index({ class: 1 });
subjectSchema.index({ teacher: 1 });

// ─── Pre-save Hook: Auto-set passMarks if not provided ───────────────────────
subjectSchema.pre("save", function (next) {
  if (this.passMarks == null || this.isModified("maxMarks")) {
    // Default pass marks = 35% of max marks, rounded up
    this.passMarks = Math.ceil(this.maxMarks * 0.35);
  }
  next();
});

// ─── Virtual: Pass percentage ─────────────────────────────────────────────────
subjectSchema.virtual("passPercentage").get(function () {
  return ((this.passMarks / this.maxMarks) * 100).toFixed(1);
});

const Subject = mongoose.model("Subject", subjectSchema);

module.exports = Subject;
