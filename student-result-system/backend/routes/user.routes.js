// routes/user.routes.js
const express = require("express");
const router = express.Router();
const {
  getAllUsers, getAllTeachers, getUserById,
  createUser, updateUser, deleteUser, assignSubjectsToTeacher,
} = require("../controllers/user.controller");
const { authenticate, authorize } = require("../middleware/auth");
const { validateCreateUser, validateUpdateUser, validateMongoId, validatePagination } = require("../middleware/validate");

router.use(authenticate);

router.get("/", authorize("admin"), validatePagination, getAllUsers);
router.get("/teachers", authorize("admin", "teacher"), getAllTeachers);
router.get("/:id", authorize("admin"), validateMongoId("id"), getUserById);
router.post("/", authorize("admin"), validateCreateUser, createUser);
router.put("/:id", authorize("admin"), validateMongoId("id"), validateUpdateUser, updateUser);
router.delete("/:id", authorize("admin"), validateMongoId("id"), deleteUser);
router.patch("/:id/assign-subjects", authorize("admin"), validateMongoId("id"), assignSubjectsToTeacher);

module.exports = router;
