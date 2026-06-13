// routes/subject.routes.js
const express = require("express");
const router = express.Router();
const {
  getAllSubjects, getSubjectById, createSubject,
  updateSubject, deleteSubject, getSubjectsByClass,
} = require("../controllers/subject.controller");
const { authenticate, authorize } = require("../middleware/auth");
const { validateCreateSubject, validateMongoId, validatePagination } = require("../middleware/validate");

router.use(authenticate);

router.get("/by-class/:class", authorize("admin", "teacher", "student"), getSubjectsByClass);
router.get("/", authorize("admin", "teacher", "student"), validatePagination, getAllSubjects);
router.get("/:id", authorize("admin", "teacher", "student"), validateMongoId("id"), getSubjectById);
router.post("/", authorize("admin"), validateCreateSubject, createSubject);
router.put("/:id", authorize("admin"), validateMongoId("id"), updateSubject);
router.delete("/:id", authorize("admin"), validateMongoId("id"), deleteSubject);

module.exports = router;
