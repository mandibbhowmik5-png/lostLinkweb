const express = require("express");
const { body } = require("express-validator");
const itemController = require("../controllers/itemController");
const { protect, optionalAuth } = require("../middleware/auth");
const { handleUpload } = require("../middleware/upload");
const validate = require("../middleware/validate");

const router = express.Router();

const itemValidation = [
  body("title").trim().isLength({ min: 2, max: 120 }).withMessage("Item name must be 2-120 characters."),
  body("category").trim().notEmpty().withMessage("Category is required."),
  body("description").trim().isLength({ min: 5, max: 2000 }).withMessage("Description must be at least 5 characters."),
  body("location").trim().isLength({ min: 2, max: 180 }).withMessage("Location is required."),
  body("eventDate").optional({ values: "falsy" }).isISO8601().withMessage("Invalid date format."),
];

router.get("/categories", itemController.getCategories);
router.get("/public/:itemId", itemController.getPublicRecoveryItem);
router.get("/", optionalAuth, itemController.getItems);
router.get("/:id/qrcode", itemController.getItemQrCode);
router.get("/:id", optionalAuth, itemController.getItemById);

router.post("/lost", protect, handleUpload, itemValidation, validate, itemController.createLostItem);
router.post("/found", protect, handleUpload, itemValidation, validate, itemController.createFoundItem);
router.post("/register", protect, handleUpload, itemValidation, validate, itemController.createRegisteredItem);

router.put("/:id", protect, handleUpload, itemController.updateItem);
router.delete("/:id", protect, itemController.deleteItem);

router.post(
  "/:id/blockchain",
  protect,
  [
    body("txHash")
      .matches(/^0x[a-fA-F0-9]{64}$/)
      .withMessage("Valid Ethereum transaction hash is required."),
  ],
  validate,
  itemController.recordBlockchainTransaction
);

module.exports = router;
