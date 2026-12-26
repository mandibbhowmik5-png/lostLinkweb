const express = require("express");
const { body } = require("express-validator");
const messageController = require("../controllers/messageController");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");

const router = express.Router();

router.use(protect);

router.get("/conversations", messageController.getConversations);
router.get("/:itemId/:otherUserId", messageController.getThread);
router.post(
  "/",
  [
    body("itemId").isMongoId().withMessage("Valid item ID is required."),
    body("recipientId").isMongoId().withMessage("Valid recipient ID is required."),
    body("body").trim().isLength({ min: 1, max: 2000 }).withMessage("Message cannot be empty."),
  ],
  validate,
  messageController.sendMessage
);

module.exports = router;
