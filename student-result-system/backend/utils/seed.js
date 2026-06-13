/**
 * utils/seed.js — Database Seed Script
 * Creates initial admin, teachers, students, subjects, and sample results.
 * Run: node utils/seed.js
 *
 * WARNING: This will CLEAR existing data. Use only for dev/testing.
 */

require("dotenv").config({ path: "../.env" });
const mongoose = require("mongoose");
const User = require("../models/User");
const Student = require("../models/Student");
const Subject = require("../models/Subject");
const Result = require("../models/Result");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/student_result_db";

const seed = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB");

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Student.deleteMany({}),
      Subject.deleteMany({}),
      Result.deleteMany({}),
    ]);
    console.log("🗑️  Cleared existing data");

    // ── 1. Create Admin ─────────────────────────────────────────────────────
    const admin = await User.create({
      name: "System Administrator",
      email: "admin@school.com",
      password: process.env.ADMIN_SEED_PASSWORD || "Admin@1234",
      role: "admin",
    });
    console.log(`👨‍💼 Admin created: ${admin.email}`);

    // ── 2. Create Teachers ──────────────────────────────────────────────────
    const teacher1 = await User.create({
      name: "Dr. Priya Sharma",
      email: "priya.sharma@school.com",
      password: "Teacher@1234",
      role: "teacher",
    });

    const teacher2 = await User.create({
      name: "Mr. Rahul Verma",
      email: "rahul.verma@school.com",
      password: "Teacher@1234",
      role: "teacher",
    });
    console.log(`👨‍🏫 Teachers created: ${teacher1.email}, ${teacher2.email}`);

    // ── 3. Create Subjects ──────────────────────────────────────────────────
    // Use create() one by one so the pre('save') hook runs and passMarks is auto-calculated
    const subjectData = [
      { name: "Mathematics",    code: "MATH10", class: "10", maxMarks: 100, teacher: teacher1._id },
      { name: "Science",        code: "SCI10",  class: "10", maxMarks: 100, teacher: teacher1._id },
      { name: "English",        code: "ENG10",  class: "10", maxMarks: 100, teacher: teacher2._id },
      { name: "Social Studies", code: "SST10",  class: "10", maxMarks: 100, teacher: teacher2._id },
      { name: "Computer Science", code: "CS10", class: "10", maxMarks: 100, teacher: teacher1._id },
    ];
    const subjects = [];
    for (const sd of subjectData) {
      const subj = await Subject.create(sd);
      subjects.push(subj);
    }

    // Assign subjects to teachers
    teacher1.assignedSubjects = [subjects[0]._id, subjects[1]._id, subjects[4]._id];
    teacher2.assignedSubjects = [subjects[2]._id, subjects[3]._id];
    await Promise.all([teacher1.save(), teacher2.save()]);
    console.log(`📚 ${subjects.length} subjects created`);

    // ── 4. Create Students ──────────────────────────────────────────────────
    const studentData = [
      { name: "Arjun Mehta", email: "arjun.mehta@student.com", roll: "10-A-001" },
      { name: "Neha Gupta", email: "neha.gupta@student.com", roll: "10-A-002" },
      { name: "Ravi Kumar", email: "ravi.kumar@student.com", roll: "10-A-003" },
      { name: "Sneha Patel", email: "sneha.patel@student.com", roll: "10-A-004" },
      { name: "Vikram Singh", email: "vikram.singh@student.com", roll: "10-A-005" },
    ];

    const createdStudents = [];
    for (const sd of studentData) {
      const user = await User.create({
        name: sd.name,
        email: sd.email,
        password: "Student@1234",
        role: "student",
      });

      const student = await Student.create({
        user: user._id,
        rollNumber: sd.roll,
        class: "10",
        section: "A",
        academicYear: "2024-2025",
        gender: Math.random() > 0.5 ? "Male" : "Female",
      });

      user.studentProfile = student._id;
      await user.save();
      createdStudents.push(student);
    }
    console.log(`🎓 ${createdStudents.length} students created`);

    // ── 5. Create Sample Results ────────────────────────────────────────────
    const examTypes = ["Mid-Term", "Final"];
    const sampleMarks = [
      [82, 75, 90, 68, 88], // Arjun
      [91, 88, 95, 85, 92], // Neha
      [55, 62, 48, 70, 60], // Ravi
      [78, 83, 72, 80, 76], // Sneha
      [30, 45, 38, 52, 35], // Vikram (some failing)
    ];

    for (const examType of examTypes) {
      for (let i = 0; i < createdStudents.length; i++) {
        const student = createdStudents[i];
        const marks = subjects.map((subj, j) => ({
          subject: subj._id,
          marksObtained: sampleMarks[i][j] + (examType === "Final" ? 5 : 0),
          maxMarks: subj.maxMarks,
          passMarks: subj.passMarks,
        }));

        await Result.create({
          student: student._id,
          examType,
          academicYear: "2024-2025",
          class: student.class,
          section: student.section,
          marks,
          enteredBy: teacher1._id,
          isPublished: true,
          publishedAt: new Date(),
        });
      }
    }
    console.log(`📊 ${createdStudents.length * examTypes.length} results created`);

    // ── Summary ─────────────────────────────────────────────────────────────
    console.log("\n🎉 Seed completed successfully!\n");
    console.log("═══════════════════════════════════════");
    console.log("📋 LOGIN CREDENTIALS");
    console.log("═══════════════════════════════════════");
    console.log("👨‍💼 Admin:");
    console.log("   Email:    admin@school.com");
    console.log("   Password: Admin@1234\n");
    console.log("👨‍🏫 Teacher 1:");
    console.log("   Email:    priya.sharma@school.com");
    console.log("   Password: Teacher@1234\n");
    console.log("👨‍🏫 Teacher 2:");
    console.log("   Email:    rahul.verma@school.com");
    console.log("   Password: Teacher@1234\n");
    console.log("🎓 Student (example):");
    console.log("   Email:    arjun.mehta@student.com");
    console.log("   Password: Student@1234");
    console.log("═══════════════════════════════════════\n");

    process.exit(0);
  } catch (err) {
    console.error("❌ Seed error:", err);
    process.exit(1);
  }
};

seed();
