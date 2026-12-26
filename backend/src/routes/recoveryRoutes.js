const express = require("express");
const { body } = require("express-validator");
const recoveryController = require("../controllers/recoveryController");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");

const router = express.Router();

router.use(protect);

router.post(
  "/request",
  [
    body("itemId").isMongoId().withMessage("Valid item ID is required."),
    body("message")
      .trim()
      .isLength({ min: 5, max: 1000 })
      .withMessage("Please provide a message of at least 5 characters."),
    body("proofDetails").optional().trim().isLength({ max: 1000 }),
    body("foundLocation").optional().trim().isLength({ max: 200 }),
    body("finderWallet")
      .optional({ values: "falsy" })
      .matches(/^0x[a-fA-F0-9]{40}$/)
      .withMessage("Invalid finder wallet address."),
  ],
  validate,
  recoveryController.createRecoveryRequest
);

router.get("/requests", recoveryController.getRecoveryRequests);
router.put("/:id/approve", recoveryController.approveRecoveryRequest);
router.put("/:id/reject", recoveryController.rejectRecoveryRequest);
router.put("/:id/complete", recoveryController.completeRecoveryRequest);

module.exports = router;
