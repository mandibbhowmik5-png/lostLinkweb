const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: "" },
  },
  { _id: false }
);

const blockchainTxSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ["register", "status_update", "recovered", "ownership_transfer"],
      required: true,
    },
    txHash: { type: String, required: true, trim: true },
    statusLabel: { type: String, default: "" },
    fromWallet: { type: String, lowercase: true, default: "" },
    finderWallet: { type: String, lowercase: true, default: "" },
    blockNumber: { type: Number },
    explorerUrl: { type: String, default: "" },
    verifiedOnServer: { type: Boolean, default: false },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const recoveryHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    finder: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    note: { type: String, default: "" },
    txHash: { type: String, default: "" },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const itemSchema = new mongoose.Schema(
  {
    itemCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, "Item name/title is required"],
      trim: true,
      minlength: [2, "Title must be at least 2 characters"],
      maxlength: [120, "Title cannot exceed 120 characters"],
    },
    type: {
      type: String,
      enum: ["lost", "found", "registered"],
      required: [true, "Item type is required"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    brand: {
      type: String,
      trim: true,
      maxlength: [80, "Brand cannot exceed 80 characters"],
      default: "",
    },
    color: {
      type: String,
      trim: true,
      maxlength: [50, "Color cannot exceed 50 characters"],
      default: "",
    },
    // Private identifying details - hidden on public QR recovery page!
    serialNumber: {
      type: String,
      trim: true,
      maxlength: [100, "Serial number cannot exceed 100 characters"],
      default: "",
    },
    privateVerificationHint: {
      type: String,
      trim: true,
      maxlength: [300, "Verification hint too long"],
      default: "",
    },
    eventDate: {
      type: Date,
      required: [true, "Date is required"],
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
      maxlength: [180, "Location cannot exceed 180 characters"],
    },
    rewardNote: {
      type: String,
      trim: true,
      maxlength: [150, "Reward note cannot exceed 150 characters"],
      default: "",
    },
    images: {
      type: [imageSchema],
      default: [],
      validate: [
        (arr) => arr.length <= 5,
        "Maximum of 5 images allowed per item",
      ],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["registered", "lost", "found", "recovery_pending", "recovered", "removed"],
      default: "registered",
    },
    moderationStatus: {
      type: String,
      enum: ["approved", "pending", "flagged", "removed"],
      default: "approved",
    },
    moderationNote: {
      type: String,
      default: "",
    },
    qrCodeDataUrl: {
      type: String,
      default: "",
    },
    recoveryPageUrl: {
      type: String,
      default: "",
    },
    blockchain: {
      isRegistered: { type: Boolean, default: false },
      blockchainItemId: { type: String, default: "" },
      itemHash: { type: String, default: "" },
      clientRefHash: { type: String, default: "" },
      ownerWallet: { type: String, lowercase: true, default: "" },
      finderWallet: { type: String, lowercase: true, default: "" },
      txHash: { type: String, default: "" },
      network: { type: String, default: "sepolia" },
      chainId: { type: Number, default: 11155111 },
      contractAddress: { type: String, default: "" },
      blockNumber: { type: Number },
      explorerUrl: { type: String, default: "" },
      statusOnChain: {
        type: String,
        enum: ["", "Registered", "Lost", "Found", "RecoveryPending", "Recovered"],
        default: "",
      },
      verifiedOnServer: { type: Boolean, default: false },
      registeredAt: { type: Date },
      transactions: {
        type: [blockchainTxSchema],
        default: [],
      },
    },
    recoveryHistory: {
      type: [recoveryHistorySchema],
      default: [],
    },
    views: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

itemSchema.index({ type: 1, status: 1, moderationStatus: 1, createdAt: -1 });
itemSchema.index({ category: 1, status: 1 });
itemSchema.index({ owner: 1, createdAt: -1 });
itemSchema.index({ "blockchain.blockchainItemId": 1 }, { sparse: true });
itemSchema.index({ "blockchain.itemHash": 1 }, { sparse: true });
itemSchema.index({
  title: "text",
  description: "text",
  location: "text",
  category: "text",
  brand: "text",
  itemCode: "text",
});

module.exports = mongoose.model("Item", itemSchema);
