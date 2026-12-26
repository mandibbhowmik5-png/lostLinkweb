const express = require("express");
const { body } = require("express-validator");
const userController = require("../controllers/userController");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");

const router = express.Router();

router.use(protect);

router.get("/profile", userController.getProfile);
router.put(
  "/profile",
  [
    body("name").optional().trim().isLength({ min: 2, max: 80 }).withMessage("Name must be 2-80 characters."),
    body("phone").optional().trim().isLength({ max: 25 }),
    body("location").optional().trim().isLength({ max: 120 }),
    body("bio").optional().trim().isLength({ max: 300 }),
    body("walletAddress")
      .optional({ values: "falsy" })
      .matches(/^0x[a-fA-F0-9]{40}$/)
      .withMessage("Invalid Ethereum wallet address."),
  ],
  validate,
  userController.updateProfile
);
router.get("/transactions", userController.getMyTransactions);

module.exports = router;
