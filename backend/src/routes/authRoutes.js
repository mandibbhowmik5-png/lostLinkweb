const express = require("express");
const { body } = require("express-validator");
const authController = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiter");
const validate = require("../middleware/validate");

const router = express.Router();

router.post(
  "/register",
  authLimiter,
  [
    body("name").trim().isLength({ min: 2, max: 80 }).withMessage("Name must be 2-80 characters."),
    body("email").isEmail().normalizeEmail().withMessage("Please enter a valid email address."),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters long."),
    body("walletAddress")
      .optional({ values: "falsy" })
      .matches(/^0x[a-fA-F0-9]{40}$/)
      .withMessage("Invalid Ethereum wallet address."),
  ],
  validate,
  authController.register
);

router.post(
  "/login",
  authLimiter,
  [
    body("email").isEmail().normalizeEmail().withMessage("Please enter a valid email address."),
    body("password").notEmpty().withMessage("Password is required."),
  ],
  validate,
  authController.login
);

router.post("/logout", protect, authController.logout);
router.get("/me", protect, authController.me);
router.get("/verify-email/:token", authController.verifyEmail);
router.post("/resend-verification", protect, authController.resendVerification);

router.post(
  "/forgot-password",
  authLimiter,
  [body("email").isEmail().normalizeEmail().withMessage("Please enter a valid email address.")],
  validate,
  authController.forgotPassword
);

router.post(
  "/reset-password",
  authLimiter,
  [
    body("token").notEmpty().withMessage("Reset token is required."),
    body("password")
      .isLength({ min: 8 })
      .withMessage("New password must be at least 8 characters long."),
  ],
  validate,
  authController.resetPassword
);

module.exports = router;
