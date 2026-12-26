const mongoose = require("mongoose");

const recoveryRequestSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    requestType: {
      type: String,
      enum: ["finder_report", "owner_claim"],
      default: "finder_report",
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "completed", "cancelled"],
      default: "pending",
    },
    message: {
      type: String,
      required: [true, "Please include a message explaining your report or claim"],
      trim: true,
      maxlength: [1000, "Message cannot exceed 1000 characters"],
    },
    proofDetails: {
      type: String,
      trim: true,
      maxlength: [1000, "Proof details cannot exceed 1000 characters"],
      default: "",
    },
    foundLocation: {
      type: String,
      trim: true,
      maxlength: [200, "Location cannot exceed 200 characters"],
      default: "",
    },
    finderWallet: {
      type: String,
      lowercase: true,
      trim: true,
      default: "",
    },
    handoverNote: {
      type: String,
      trim: true,
      maxlength: [500, "Handover note cannot exceed 500 characters"],
      default: "",
    },
    approvalNote: {
      type: String,
      trim: true,
      maxlength: [500, "Note cannot exceed 500 characters"],
      default: "",
    },
    completionTxHash: {
      type: String,
      trim: true,
      default: "",
    },
    approvedAt: { type: Date },
    rejectedAt: { type: Date },
    completedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

recoveryRequestSchema.index({ item: 1, status: 1 });
recoveryRequestSchema.index({ owner: 1, createdAt: -1 });
recoveryRequestSchema.index({ requester: 1, createdAt: -1 });

module.exports = mongoose.model("RecoveryRequest", recoveryRequestSchema);
