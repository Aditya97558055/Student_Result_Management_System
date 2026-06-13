// routes/dashboard.routes.js
const express = require("express");
const router = express.Router();
const { getAdminStats, getTeacherStats, getStudentStats } = require("../controllers/dashboard.controller");
const { authenticate, authorize } = require("../middleware/auth");

router.use(authenticate);

router.get("/admin", authorize("admin"), getAdminStats);
router.get("/teacher", authorize("teacher"), getTeacherStats);
router.get("/student", authorize("student"), getStudentStats);

module.exports = router;
