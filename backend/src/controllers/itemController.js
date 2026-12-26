const mongoose = require("mongoose");
const Item = require("../models/Item");
const Category = require("../models/Category");
const Notification = require("../models/Notification");
const { uploadBufferToCloudinary, deleteFromCloudinary, isConfigured: cloudinaryReady } = require("../config/cloudinary");
const {
  verifyTransactionReceipt,
  buildExplorerTxUrl,
  STATUS_MAP,
  isValidAddress,
} = require("../config/blockchain");
const env = require("../config/env");
const { generateItemCode } = require("../utils/tokens");
const { computeItemHash, computeClientRefHash } = require("../utils/cryptoHash");
const { generateItemQrCode } = require("../utils/qrcode");
const asyncHandler = require("../utils/asyncHandler");

const DEFAULT_CATEGORIES = [
  { name: "Electronics", slug: "electronics", icon: "Smartphone", description: "Phones, laptops, tablets, headphones, cameras" },
  { name: "Wallets & IDs", slug: "wallets-ids", icon: "Wallet", description: "Wallets, cards, passports, driver licenses" },
  { name: "Keys", slug: "keys", icon: "Key", description: "House keys, car fobs, office keycards" },
  { name: "Bags & Luggage", slug: "bags-luggage", icon: "Briefcase", description: "Backpacks, suitcases, handbags, purses" },
  { name: "Jewelry & Watches", slug: "jewelry-watches", icon: "Watch", description: "Rings, necklaces, watches, bracelets" },
  { name: "Documents", slug: "documents", icon: "FileText", description: "Notebooks, folders, certificates, mail" },
  { name: "Accessories", slug: "accessories", icon: "Glasses", description: "Glasses, umbrellas, hats, scarves" },
  { name: "Other", slug: "other", icon: "Package", description: "Miscellaneous personal belongings" },
];

function sanitizePublicItem(item) {
  const obj = item.toObject ? item.toObject() : { ...item };
  delete obj.serialNumber;
  delete obj.privateVerificationHint;
  if (obj.owner && typeof obj.owner === "object") {
    obj.owner = {
      _id: obj.owner._id,
      name: obj.owner.name,
      avatar: obj.owner.avatar || "",
      walletAddress: obj.owner.walletAddress
        ? `${obj.owner.walletAddress.slice(0, 6)}...${obj.owner.walletAddress.slice(-4)}`
        : "",
    };
  }
  return obj;
}

function sanitizeListingForViewer(item, viewerUser) {
  const isOwner =
    viewerUser &&
    item.owner &&
    (item.owner._id ? item.owner._id.toString() : item.owner.toString()) ===
      viewerUser._id.toString();
  const isAdmin = viewerUser && viewerUser.role === "admin";

  if (isOwner || isAdmin) {
    return item.toObject ? item.toObject() : item;
  }

  return sanitizePublicItem(item);
}

async function generateUniqueItemCode() {
  for (let i = 0; i < 6; i += 1) {
    const code = generateItemCode();
    const exists = await Item.exists({ itemCode: code });
    if (!exists) return code;
  }
  return `${generateItemCode()}-${Date.now().toString(36).toUpperCase()}`;
}

async function createItemWithType(req, res, itemType) {
  const {
    title,
    category,
    description,
    brand = "",
    color = "",
    serialNumber = "",
    privateVerificationHint = "",
    eventDate,
    location,
    rewardNote = "",
  } = req.body;

  // Handle uploaded images via Cloudinary
  const images = [];
  if (Array.isArray(req.files) && req.files.length > 0) {
    if (!cloudinaryReady) {
      return res.status(503).json({
        success: false,
        message:
          "Image uploads require Cloudinary credentials in backend .env (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).",
      });
    }
    for (const file of req.files) {
      const uploaded = await uploadBufferToCloudinary(file.buffer, "lostlink/items");
      images.push(uploaded);
    }
  }

  const itemCode = await generateUniqueItemCode();
  const parsedDate = eventDate ? new Date(eventDate) : new Date();
  const itemHash = computeItemHash({
    itemCode,
    title,
    category,
    brand,
    color,
    serialNumber,
    eventDate: parsedDate,
  });
  const clientRefHash = computeClientRefHash(itemCode);

  const { recoveryPageUrl, qrCodeDataUrl } = await generateItemQrCode(itemCode);

  const statusMap = {
    lost: "lost",
    found: "found",
    registered: "registered",
  };

  const item = await Item.create({
    itemCode,
    title,
    type: itemType,
    category,
    description,
    brand,
    color,
    serialNumber,
    privateVerificationHint,
    eventDate: parsedDate,
    location,
    rewardNote,
    images,
    owner: req.user._id,
    status: statusMap[itemType] || "registered",
    qrCodeDataUrl,
    recoveryPageUrl,
    blockchain: {
      isRegistered: false,
      itemHash,
      clientRefHash,
      network: "sepolia",
      chainId: env.blockchain.chainId,
      contractAddress: env.blockchain.contractAddress,
      transactions: [],
    },
    recoveryHistory: [
      {
        status: statusMap[itemType] || "registered",
        actor: req.user._id,
        note: `Item ${itemType} report created (${itemCode})`,
        timestamp: new Date(),
      },
    ],
  });

  const populated = await Item.findById(item._id).populate(
    "owner",
    "name email avatar walletAddress"
  );

  res.status(201).json({
    success: true,
    message: `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} item report created successfully.`,
    item: populated,
  });
}

exports.createLostItem = asyncHandler(async (req, res) => {
  await createItemWithType(req, res, "lost");
});

exports.createFoundItem = asyncHandler(async (req, res) => {
  await createItemWithType(req, res, "found");
});

exports.createRegisteredItem = asyncHandler(async (req, res) => {
  await createItemWithType(req, res, "registered");
});

exports.getCategories = asyncHandler(async (req, res) => {
  let categories = await Category.find({ isActive: true }).sort({ name: 1 });
  if (categories.length === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES, { ordered: false }).catch(() => {});
    categories = await Category.find({ isActive: true }).sort({ name: 1 });
  }
  res.json({
    success: true,
    categories,
  });
});

exports.getItems = asyncHandler(async (req, res) => {
  const {
    type,
    category,
    status,
    search,
    location,
    verifiedOnly,
    mine,
    page = 1,
    limit = 12,
    sort = "newest",
  } = req.query;

  const filter = {
    moderationStatus: { $ne: "removed" },
    status: { $ne: "removed" },
  };

  if (mine === "true" && req.user) {
    filter.owner = req.user._id;
    delete filter.moderationStatus;
  } else {
    filter.moderationStatus = "approved";
  }

  if (type && ["lost", "found", "registered"].includes(type)) {
    filter.type = type;
  }
  if (category && category !== "all") {
    filter.category = category;
  }
  if (status && status !== "all") {
    filter.status = status;
  }
  if (verifiedOnly === "true") {
    filter["blockchain.isRegistered"] = true;
  }
  if (location && location.trim()) {
    filter.location = { $regex: location.trim(), $options: "i" };
  }
  if (search && search.trim()) {
    const q = search.trim();
    filter.$or = [
      { title: { $regex: q, $options: "i" } },
      { description: { $regex: q, $options: "i" } },
      { itemCode: { $regex: q, $options: "i" } },
      { brand: { $regex: q, $options: "i" } },
      { color: { $regex: q, $options: "i" } },
      { location: { $regex: q, $options: "i" } },
      { category: { $regex: q, $options: "i" } },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    eventDate: { eventDate: -1 },
  };

  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate("owner", "name avatar walletAddress")
      .sort(sortMap[sort] || sortMap.newest)
      .skip(skip)
      .limit(limitNum),
    Item.countDocuments(filter),
  ]);

  const sanitized = items.map((item) => sanitizeListingForViewer(item, req.user));

  res.json({
    success: true,
    items: sanitized,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

exports.getItemById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  let item = null;

  if (mongoose.Types.ObjectId.isValid(id)) {
    item = await Item.findById(id).populate("owner", "name avatar walletAddress createdAt");
  }
  if (!item) {
    item = await Item.findOne({ itemCode: id.toUpperCase() }).populate(
      "owner",
      "name avatar walletAddress createdAt"
    );
  }

  if (!item || item.moderationStatus === "removed") {
    return res.status(404).json({
      success: false,
      message: "Item not found.",
    });
  }

  item.views += 1;
  await item.save({ validateBeforeSave: false });

  res.json({
    success: true,
    item: sanitizeListingForViewer(item, req.user),
  });
});

exports.getPublicRecoveryItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  let item = null;

  if (mongoose.Types.ObjectId.isValid(itemId)) {
    item = await Item.findById(itemId).populate("owner", "name avatar walletAddress");
  }
  if (!item) {
    item = await Item.findOne({
      $or: [
        { itemCode: itemId.toUpperCase() },
        { "blockchain.blockchainItemId": itemId },
      ],
    }).populate("owner", "name avatar walletAddress");
  }

  if (!item || item.moderationStatus === "removed") {
    return res.status(404).json({
      success: false,
      message: "No registered item found for this recovery code.",
    });
  }

  // Strictly strip private information for public QR recovery page
  const safe = sanitizePublicItem(item);
  res.json({
    success: true,
    item: {
      _id: safe._id,
      itemCode: safe.itemCode,
      title: safe.title,
      type: safe.type,
      category: safe.category,
      description: safe.description,
      brand: safe.brand,
      color: safe.color,
      eventDate: safe.eventDate,
      location: safe.location,
      rewardNote: safe.rewardNote,
      images: safe.images,
      status: safe.status,
      owner: safe.owner,
      qrCodeDataUrl: safe.qrCodeDataUrl,
      recoveryPageUrl: safe.recoveryPageUrl,
      blockchain: {
        isRegistered: safe.blockchain?.isRegistered || false,
        blockchainItemId: safe.blockchain?.blockchainItemId || "",
        itemHash: safe.blockchain?.itemHash || "",
        txHash: safe.blockchain?.txHash || "",
        network: safe.blockchain?.network || "sepolia",
        chainId: safe.blockchain?.chainId || 11155111,
        explorerUrl: safe.blockchain?.explorerUrl || "",
        statusOnChain: safe.blockchain?.statusOnChain || "",
        verifiedOnServer: safe.blockchain?.verifiedOnServer || false,
        registeredAt: safe.blockchain?.registeredAt || null,
      },
      createdAt: safe.createdAt,
    },
  });
});

exports.updateItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await Item.findById(id);

  if (!item) {
    return res.status(404).json({ success: false, message: "Item not found." });
  }

  const isOwner = item.owner.toString() === req.user._id.toString();
  const isAdmin = req.user.role === "admin";
  if (!isOwner && !isAdmin) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to edit this item.",
    });
  }

  const allowedFields = [
    "title",
    "category",
    "description",
    "brand",
    "color",
    "serialNumber",
    "privateVerificationHint",
    "eventDate",
    "location",
    "rewardNote",
    "type",
    "status",
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      item[field] = req.body[field];
    }
  }

  // Only allow uploading new images if Cloudinary is configured
  if (Array.isArray(req.files) && req.files.length > 0) {
    if (!cloudinaryReady) {
      return res.status(503).json({
        success: false,
        message: "Cloudinary is not configured for image uploads.",
      });
    }
    const availableSlots = Math.max(0, 5 - item.images.length);
    for (const file of req.files.slice(0, availableSlots)) {
      const uploaded = await uploadBufferToCloudinary(file.buffer, "lostlink/items");
      item.images.push(uploaded);
    }
  }

  // Recompute hash only if NOT yet registered on-chain (on-chain hash must stay immutable!)
  if (!item.blockchain.isRegistered) {
    item.blockchain.itemHash = computeItemHash({
      itemCode: item.itemCode,
      title: item.title,
      category: item.category,
      brand: item.brand,
      color: item.color,
      serialNumber: item.serialNumber,
      eventDate: item.eventDate,
    });
  }

  await item.save();

  res.json({
    success: true,
    message: "Item updated successfully.",
    item,
  });
});

exports.deleteItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await Item.findById(id);

  if (!item) {
    return res.status(404).json({ success: false, message: "Item not found." });
  }

  const isOwner = item.owner.toString() === req.user._id.toString();
  const isAdmin = req.user.role === "admin";
  if (!isOwner && !isAdmin) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to delete this item.",
    });
  }

  for (const img of item.images || []) {
    await deleteFromCloudinary(img.publicId);
  }

  await item.deleteOne();

  res.json({
    success: true,
    message: "Item deleted successfully.",
  });
});

exports.getItemQrCode = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, message: "Item not found." });
  }

  if (!item.qrCodeDataUrl) {
    const { recoveryPageUrl, qrCodeDataUrl } = await generateItemQrCode(item.itemCode);
    item.recoveryPageUrl = recoveryPageUrl;
    item.qrCodeDataUrl = qrCodeDataUrl;
    await item.save({ validateBeforeSave: false });
  }

  res.json({
    success: true,
    itemCode: item.itemCode,
    recoveryPageUrl: item.recoveryPageUrl,
    qrCodeDataUrl: item.qrCodeDataUrl,
  });
});

exports.recordBlockchainTransaction = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    action = "register",
    txHash,
    blockchainItemId,
    itemHash,
    ownerWallet,
    finderWallet = "",
    statusOnChain = "Registered",
    chainId,
    contractAddress,
  } = req.body;

  const item = await Item.findById(id);
  if (!item) {
    return res.status(404).json({ success: false, message: "Item not found." });
  }

  if (item.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Only the item owner can record blockchain ownership transactions.",
    });
  }

  if (!txHash || !/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
    return res.status(400).json({
      success: false,
      message: "A valid 66-character Ethereum transaction hash is required.",
    });
  }

  // Prevent unauthorized ownership hijack once registered on-chain
  if (
    action === "register" &&
    item.blockchain.isRegistered &&
    item.blockchain.txHash !== txHash
  ) {
    return res.status(409).json({
      success: false,
      message: "This item is already registered on the blockchain.",
    });
  }

  // Perform server-side receipt verification when RPC is configured
  let verifiedOnServer = false;
  let blockNumber;
  let verifiedStatusLabel = statusOnChain;
  let verifiedItemId = blockchainItemId || item.blockchain.blockchainItemId;
  let verifiedOwner = ownerWallet ? ownerWallet.toLowerCase() : item.blockchain.ownerWallet;

  try {
    const verification = await verifyTransactionReceipt(txHash);
    if (verification.configured && !verification.verified) {
      return res.status(400).json({
        success: false,
        message: `On-chain verification failed: ${verification.reason}`,
      });
    }
    if (verification.verified) {
      verifiedOnServer = true;
      blockNumber = verification.blockNumber;
      const regEvent = verification.events.find((e) => e.name === "ItemRegistered");
      if (regEvent) {
        verifiedItemId = regEvent.args.itemId;
        verifiedOwner = String(regEvent.args.owner).toLowerCase();
        verifiedStatusLabel = STATUS_MAP[Number(regEvent.args.status)] || statusOnChain;
      }
      const statusEvent = verification.events.find((e) => e.name === "ItemStatusUpdated");
      if (statusEvent) {
        verifiedStatusLabel = STATUS_MAP[Number(statusEvent.args.newStatus)] || statusOnChain;
      }
    }
  } catch (err) {
    console.warn("Server-side blockchain verification skipped:", err.message);
  }

  const explorerUrl = buildExplorerTxUrl(txHash);

  item.blockchain.isRegistered = true;
  item.blockchain.blockchainItemId = verifiedItemId || item.blockchain.blockchainItemId;
  item.blockchain.itemHash = itemHash || item.blockchain.itemHash;
  item.blockchain.ownerWallet = verifiedOwner || (isValidAddress(req.user.walletAddress) ? req.user.walletAddress : "");
  if (finderWallet && isValidAddress(finderWallet)) {
    item.blockchain.finderWallet = finderWallet.toLowerCase();
  }
  item.blockchain.txHash = txHash;
  item.blockchain.chainId = Number(chainId) || env.blockchain.chainId;
  item.blockchain.contractAddress = contractAddress || env.blockchain.contractAddress;
  if (blockNumber) item.blockchain.blockNumber = blockNumber;
  item.blockchain.explorerUrl = explorerUrl;
  item.blockchain.statusOnChain = verifiedStatusLabel;
  item.blockchain.verifiedOnServer = verifiedOnServer;
  if (action === "register" && !item.blockchain.registeredAt) {
    item.blockchain.registeredAt = new Date();
  }

  item.blockchain.transactions.push({
    action,
    txHash,
    statusLabel: verifiedStatusLabel,
    fromWallet: verifiedOwner || "",
    finderWallet: finderWallet ? finderWallet.toLowerCase() : "",
    blockNumber,
    explorerUrl,
    verifiedOnServer,
    timestamp: new Date(),
  });

  if (verifiedStatusLabel === "Recovered") {
    item.status = "recovered";
  } else if (verifiedStatusLabel === "RecoveryPending") {
    item.status = "recovery_pending";
  } else if (verifiedStatusLabel === "Lost") {
    item.status = "lost";
  } else if (verifiedStatusLabel === "Found") {
    item.status = "found";
  }

  item.recoveryHistory.push({
    status: item.status,
    actor: req.user._id,
    note: `Blockchain ${action} recorded (${verifiedStatusLabel})${verifiedOnServer ? " - verified on-chain" : ""}`,
    txHash,
    timestamp: new Date(),
  });

  await item.save();

  await Notification.create({
    user: req.user._id,
    type: "blockchain_verified",
    title: "Blockchain Transaction Recorded",
    message: `"${item.title}" (${item.itemCode}) was recorded on Sepolia with status ${verifiedStatusLabel}.`,
    link: `/items/${item._id}`,
    metadata: { itemId: item._id, txHash, verifiedOnServer },
  });

  res.json({
    success: true,
    message: verifiedOnServer
      ? "Blockchain transaction verified on-chain and saved."
      : "Blockchain transaction recorded successfully.",
    verifiedOnServer,
    item,
  });
});
