// routes/result.routes.js
const express = require("express");
const router = express.Router();
const {
  createResult, updateResult, getAllResults, getResultsByStudent,
  getResultById, publishResult, bulkPublishResults, deleteResult, getMyResults,
} = require("../controllers/result.controller");
const { authenticate, authorize } = require("../middleware/auth");
const { validateCreateResult, validateMongoId, validatePagination } = require("../middleware/validate");

router.use(authenticate);

// ── Specific (non-param) routes MUST come before param routes ──────────────────
router.get("/my-results",       authorize("student"),                   getMyResults);
router.patch("/publish-bulk",   authorize("admin"),                     bulkPublishResults);  // ← FIXED: moved before /:id

router.get("/student/:studentId", authorize("admin", "teacher", "student"), validateMongoId("studentId"), getResultsByStudent);
router.get("/",                 authorize("admin", "teacher"),           validatePagination, getAllResults);
router.get("/:id",              authorize("admin", "teacher", "student"), validateMongoId("id"), getResultById);
router.post("/",                authorize("admin", "teacher"),           validateCreateResult, createResult);
router.put("/:id",              authorize("admin", "teacher"),           validateMongoId("id"), updateResult);
router.patch("/:id/publish",    authorize("admin"),                     validateMongoId("id"), publishResult);
router.delete("/:id",           authorize("admin"),                     validateMongoId("id"), deleteResult);

module.exports = router;
