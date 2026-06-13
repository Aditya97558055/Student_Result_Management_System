// routes/auth.routes.js
const express = require("express");
const router = express.Router();
const { login, getMe, changePassword, logout } = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/auth");
const { validateLogin } = require("../middleware/validate");

router.post("/login", validateLogin, login);
router.get("/me", authenticate, getMe);
router.patch("/change-password", authenticate, changePassword);
router.post("/logout", authenticate, logout);

module.exports = router;
