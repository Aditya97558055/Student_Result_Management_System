/**
 * models/Student.js — Student profile model
 * Stores academic profile information, separate from authentication (User model).
 * A Student User account links to this profile via studentProfile field.
 */

const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    // Linked User account
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    // Unique roll number assigned by admin
    rollNumber: {
      type: String,
      required: [true, "Roll number is required"],
      unique: true,
      trim: true,
      uppercase: true,
      match: [/^[A-Z0-9-]+$/, "Roll number can only contain letters, numbers, and hyphens"],
    },
    // Academic class (e.g., "10A", "12-Science")
    class: {
      type: String,
      required: [true, "Class is required"],
      trim: true,
      maxlength: [20, "Class name too long"],
    },
    section: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [5, "Section too long"],
      default: "A",
    },
    // Academic year (e.g., "2024-2025")
    academicYear: {
      type: String,
      required: [true, "Academic year is required"],
      match: [/^\d{4}-\d{4}$/, "Academic year must be in format YYYY-YYYY"],
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other"],
      default: "Male",
    },
    guardianName: {
      type: String,
      trim: true,
      maxlength: [100, "Guardian name too long"],
    },
    guardianContact: {
      type: String,
      trim: true,
      match: [/^[+\d\s\-()]{7,20}$/, "Invalid contact number format"],
    },
    address: {
      type: String,
      trim: true,
      maxlength: [300, "Address too long"],
    },
    photo: {
      type: String, // URL / path to photo
      default: null,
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
// rollNumber index auto-created by unique:true in schema
studentSchema.index({ class: 1, section: 1 });
studentSchema.index({ academicYear: 1 });

// ─── Virtual: Full class display (e.g., "10 - A") ────────────────────────────
studentSchema.virtual("classDisplay").get(function () {
  return `${this.class} - ${this.section}`;
});

const Student = mongoose.model("Student", studentSchema);

module.exports = Student;
