// routes/student.routes.js
const express = require("express");
const router = express.Router();
const {
  getAllStudents, getStudentById, createStudent,
  updateStudent, deleteStudent, getMyProfile, getClasses,
} = require("../controllers/student.controller");
const { authenticate, authorize } = require("../middleware/auth");
const { validateCreateStudent, validateMongoId, validatePagination } = require("../middleware/validate");

router.use(authenticate);

router.get("/me", authorize("student"), getMyProfile);
router.get("/classes", authorize("admin", "teacher"), getClasses);
router.get("/", authorize("admin", "teacher"), validatePagination, getAllStudents);
router.get("/:id", authorize("admin", "teacher", "student"), validateMongoId("id"), getStudentById);
router.post("/", authorize("admin"), validateCreateStudent, createStudent);
router.put("/:id", authorize("admin"), validateMongoId("id"), updateStudent);
router.delete("/:id", authorize("admin"), validateMongoId("id"), deleteStudent);

module.exports = router;
