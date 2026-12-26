const User = require("../models/User");
const Item = require("../models/Item");
const Category = require("../models/Category");
const RecoveryRequest = require("../models/RecoveryRequest");
const Notification = require("../models/Notification");
const { deleteFromCloudinary } = require("../config/cloudinary");
const asyncHandler = require("../utils/asyncHandler");

exports.getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalLostItems,
    totalFoundItems,
    totalRegisteredItems,
    totalRecoveredItems,
    pendingReports,
    onChainItems,
    totalRecoveryRequests,
    recentItems,
    recentUsers,
  ] = await Promise.all([
    User.countDocuments(),
    Item.countDocuments({ type: "lost", moderationStatus: { $ne: "removed" } }),
    Item.countDocuments({ type: "found", moderationStatus: { $ne: "removed" } }),
    Item.countDocuments({ type: "registered", moderationStatus: { $ne: "removed" } }),
    Item.countDocuments({ status: "recovered" }),
    Item.countDocuments({ moderationStatus: { $in: ["pending", "flagged"] } }),
    Item.countDocuments({ "blockchain.isRegistered": true }),
    RecoveryRequest.countDocuments(),
    Item.find()
      .populate("owner", "name email")
      .sort({ createdAt: -1 })
      .limit(8),
    User.find().select("-password").sort({ createdAt: -1 }).limit(6),
  ]);

  res.json({
    success: true,
    stats: {
      totalUsers,
      totalLostItems,
      totalFoundItems,
      totalRegisteredItems,
      totalRecoveredItems,
      pendingReports,
      onChainItems,
      totalRecoveryRequests,
    },
    recentItems,
    recentUsers,
  });
});

exports.getUsers = asyncHandler(async (req, res) => {
  const { search = "", role = "" } = req.query;
  const filter = {};
  if (role && ["user", "admin"].includes(role)) {
    filter.role = role;
  }
  if (search.trim()) {
    filter.$or = [
      { name: { $regex: search.trim(), $options: "i" } },
      { email: { $regex: search.trim(), $options: "i" } },
      { walletAddress: { $regex: search.trim(), $options: "i" } },
    ];
  }

  const users = await User.find(filter).select("-password").sort({ createdAt: -1 });
  res.json({ success: true, users });
});

exports.updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!["user", "admin"].includes(role)) {
    return res.status(400).json({ success: false, message: "Invalid role." });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true }
  ).select("-password");

  if (!user) {
    return res.status(404).json({ success: false, message: "User not found." });
  }

  res.json({ success: true, message: "User role updated.", user });
});

exports.updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  if (req.params.id === req.user._id.toString() && !isActive) {
    return res.status(400).json({
      success: false,
      message: "You cannot suspend your own admin account.",
    });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: Boolean(isActive) },
    { new: true }
  ).select("-password");

  if (!user) {
    return res.status(404).json({ success: false, message: "User not found." });
  }

  res.json({
    success: true,
    message: `User account ${user.isActive ? "activated" : "suspended"}.`,
    user,
  });
});

exports.getAllItemsForModeration = asyncHandler(async (req, res) => {
  const { moderationStatus = "", type = "", search = "" } = req.query;
  const filter = {};
  if (moderationStatus && ["approved", "pending", "flagged", "removed"].includes(moderationStatus)) {
    filter.moderationStatus = moderationStatus;
  }
  if (type && ["lost", "found", "registered"].includes(type)) {
    filter.type = type;
  }
  if (search.trim()) {
    filter.$or = [
      { title: { $regex: search.trim(), $options: "i" } },
      { itemCode: { $regex: search.trim(), $options: "i" } },
      { category: { $regex: search.trim(), $options: "i" } },
    ];
  }

  const items = await Item.find(filter)
    .populate("owner", "name email walletAddress")
    .sort({ createdAt: -1 });

  res.json({ success: true, items });
});

exports.moderateItem = asyncHandler(async (req, res) => {
  const { moderationStatus, moderationNote = "" } = req.body;
  if (!["approved", "pending", "flagged", "removed"].includes(moderationStatus)) {
    return res.status(400).json({ success: false, message: "Invalid moderation status." });
  }

  const item = await Item.findById(req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, message: "Item not found." });
  }

  item.moderationStatus = moderationStatus;
  item.moderationNote = moderationNote;
  if (moderationStatus === "removed") {
    item.status = "removed";
  }
  await item.save();

  await Notification.create({
    user: item.owner,
    type: "moderation",
    title: `Listing Moderation Update (${item.itemCode})`,
    message: `Your listing "${item.title}" status was updated to ${moderationStatus}.${
      moderationNote ? ` Reason: ${moderationNote}` : ""
    }`,
    link: `/items/${item._id}`,
  });

  res.json({
    success: true,
    message: `Item moderation status set to ${moderationStatus}.`,
    item,
  });
});

exports.deleteItemAdmin = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, message: "Item not found." });
  }

  for (const img of item.images || []) {
    await deleteFromCloudinary(img.publicId);
  }

  await RecoveryRequest.deleteMany({ item: item._id });
  await item.deleteOne();

  res.json({
    success: true,
    message: "Fraudulent/flagged item permanently removed.",
  });
});

exports.getAllCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ name: 1 });
  res.json({ success: true, categories });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const { name, description = "", icon = "Package" } = req.body;
  const slug = String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const existing = await Category.findOne({ $or: [{ name }, { slug }] });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: "A category with this name already exists.",
    });
  }

  const category = await Category.create({ name, slug, description, icon });
  res.status(201).json({
    success: true,
    message: "Category created successfully.",
    category,
  });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const { name, description, icon, isActive } = req.body;
  const category = await Category.findById(req.params.id);
  if (!category) {
    return res.status(404).json({ success: false, message: "Category not found." });
  }

  if (name !== undefined) {
    category.name = name;
    category.slug = String(name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }
  if (description !== undefined) category.description = description;
  if (icon !== undefined) category.icon = icon;
  if (typeof isActive === "boolean") category.isActive = isActive;

  await category.save();
  res.json({ success: true, message: "Category updated.", category });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) {
    return res.status(404).json({ success: false, message: "Category not found." });
  }
  res.json({ success: true, message: "Category deleted." });
});
