const express = require("express");
const { body } = require("express-validator");
const adminController = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/auth");
const validate = require("../middleware/validate");

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/dashboard", adminController.getDashboardStats);
router.get("/users", adminController.getUsers);
router.put("/users/:id/role", adminController.updateUserRole);
router.put("/users/:id/status", adminController.updateUserStatus);

router.get("/items", adminController.getAllItemsForModeration);
router.put("/items/:id/moderate", adminController.moderateItem);
router.delete("/items/:id", adminController.deleteItemAdmin);

router.get("/categories", adminController.getAllCategories);
router.post(
  "/categories",
  [body("name").trim().isLength({ min: 2, max: 60 }).withMessage("Category name is required.")],
  validate,
  adminController.createCategory
);
router.put("/categories/:id", adminController.updateCategory);
router.delete("/categories/:id", adminController.deleteCategory);

module.exports = router;
