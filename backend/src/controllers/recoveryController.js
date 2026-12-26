const RecoveryRequest = require("../models/RecoveryRequest");
const Item = require("../models/Item");
const User = require("../models/User");
const Notification = require("../models/Notification");
const env = require("../config/env");
const { sendMail } = require("../config/mailer");
const { recoveryNotificationEmail } = require("../utils/emailTemplates");
const { isValidAddress } = require("../config/blockchain");
const asyncHandler = require("../utils/asyncHandler");

exports.createRecoveryRequest = asyncHandler(async (req, res) => {
  const { itemId, message, proofDetails = "", foundLocation = "", finderWallet = "" } = req.body;

  const item = await Item.findById(itemId).populate("owner", "name email emailNotifications");
  if (!item || item.moderationStatus === "removed") {
    return res.status(404).json({
      success: false,
      message: "Item not found.",
    });
  }

  if (item.owner._id.toString() === req.user._id.toString()) {
    return res.status(400).json({
      success: false,
      message: "You cannot submit a recovery request for your own item.",
    });
  }

  if (item.status === "recovered") {
    return res.status(400).json({
      success: false,
      message: "This item has already been marked as recovered.",
    });
  }

  const existingPending = await RecoveryRequest.findOne({
    item: item._id,
    requester: req.user._id,
    status: { $in: ["pending", "approved"] },
  });

  if (existingPending) {
    return res.status(409).json({
      success: false,
      message: "You already have an active recovery request for this item.",
    });
  }

  const normalizedWallet =
    finderWallet && isValidAddress(finderWallet)
      ? finderWallet.toLowerCase()
      : req.user.walletAddress || "";

  const requestType = item.type === "found" ? "owner_claim" : "finder_report";

  const recoveryRequest = await RecoveryRequest.create({
    item: item._id,
    owner: item.owner._id,
    requester: req.user._id,
    requestType,
    message,
    proofDetails,
    foundLocation,
    finderWallet: normalizedWallet,
    status: "pending",
  });

  await Notification.create({
    user: item.owner._id,
    type: "recovery_request",
    title: "New Recovery Request",
    message: `${req.user.name} submitted a ${
      requestType === "owner_claim" ? "claim" : "found report"
    } for "${item.title}" (${item.itemCode}).`,
    link: "/dashboard/recovery",
    metadata: { itemId: item._id, recoveryRequestId: recoveryRequest._id },
  });

  if (item.owner.emailNotifications !== false) {
    const emailPayload = recoveryNotificationEmail({
      recipientName: item.owner.name,
      itemTitle: item.title,
      itemCode: item.itemCode,
      statusText: `${req.user.name} has submitted a new recovery request for your item.`,
      message,
      detailUrl: `${env.clientUrl}/dashboard/recovery`,
    });
    sendMail({ to: item.owner.email, ...emailPayload }).catch((err) =>
      console.warn("Recovery email error:", err.message)
    );
  }

  const populated = await RecoveryRequest.findById(recoveryRequest._id)
    .populate("item", "itemCode title type category status images blockchain")
    .populate("owner", "name avatar walletAddress")
    .populate("requester", "name avatar walletAddress");

  res.status(201).json({
    success: true,
    message: "Recovery request submitted successfully. The owner has been notified.",
    recoveryRequest: populated,
  });
});

exports.getRecoveryRequests = asyncHandler(async (req, res) => {
  const { scope = "all", status } = req.query;

  const filter = {};
  if (scope === "incoming") {
    filter.owner = req.user._id;
  } else if (scope === "outgoing") {
    filter.requester = req.user._id;
  } else {
    filter.$or = [{ owner: req.user._id }, { requester: req.user._id }];
  }

  if (status && ["pending", "approved", "rejected", "completed", "cancelled"].includes(status)) {
    filter.status = status;
  }

  const requests = await RecoveryRequest.find(filter)
    .populate("item", "itemCode title type category status images location blockchain")
    .populate("owner", "name avatar walletAddress")
    .populate("requester", "name avatar walletAddress")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    requests,
  });
});

exports.approveRecoveryRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { approvalNote = "", handoverNote = "" } = req.body;

  const request = await RecoveryRequest.findById(id)
    .populate("item")
    .populate("requester", "name email emailNotifications");

  if (!request) {
    return res.status(404).json({ success: false, message: "Recovery request not found." });
  }

  if (request.owner.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Only the item owner can approve this recovery request.",
    });
  }

  if (request.status !== "pending") {
    return res.status(400).json({
      success: false,
      message: `Cannot approve a request with status "${request.status}".`,
    });
  }

  request.status = "approved";
  request.approvalNote = approvalNote;
  request.handoverNote = handoverNote;
  request.approvedAt = new Date();
  await request.save();

  const item = request.item;
  if (item) {
    item.status = "recovery_pending";
    item.recoveryHistory.push({
      status: "recovery_pending",
      actor: req.user._id,
      finder: request.requester._id,
      note: `Recovery request approved for ${request.requester.name}. ${approvalNote}`.trim(),
      timestamp: new Date(),
    });
    await item.save();
  }

  await Notification.create({
    user: request.requester._id,
    type: "recovery_approved",
    title: "Recovery Request Approved",
    message: `Your recovery request for "${item.title}" (${item.itemCode}) was approved. You can now coordinate safely via messages.`,
    link: "/dashboard/messages",
    metadata: { itemId: item._id, recoveryRequestId: request._id },
  });

  if (request.requester.emailNotifications !== false) {
    const emailPayload = recoveryNotificationEmail({
      recipientName: request.requester.name,
      itemTitle: item.title,
      itemCode: item.itemCode,
      statusText: "Your recovery request has been approved by the owner! Coordinate the return using LostLink private messaging.",
      message: approvalNote || handoverNote,
      detailUrl: `${env.clientUrl}/dashboard/recovery`,
    });
    sendMail({ to: request.requester.email, ...emailPayload }).catch(() => {});
  }

  res.json({
    success: true,
    message: "Recovery request approved. Item status updated to Recovery Pending.",
    recoveryRequest: request,
  });
});

exports.rejectRecoveryRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { approvalNote = "" } = req.body;

  const request = await RecoveryRequest.findById(id)
    .populate("item")
    .populate("requester", "name email emailNotifications");

  if (!request) {
    return res.status(404).json({ success: false, message: "Recovery request not found." });
  }

  if (request.owner.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Only the item owner can reject this recovery request.",
    });
  }

  if (request.status !== "pending") {
    return res.status(400).json({
      success: false,
      message: `Cannot reject a request with status "${request.status}".`,
    });
  }

  request.status = "rejected";
  request.approvalNote = approvalNote;
  request.rejectedAt = new Date();
  await request.save();

  await Notification.create({
    user: request.requester._id,
    type: "recovery_rejected",
    title: "Recovery Request Declined",
    message: `Your recovery request for "${request.item.title}" (${request.item.itemCode}) was declined.`,
    link: "/dashboard/recovery",
    metadata: { itemId: request.item._id, recoveryRequestId: request._id },
  });

  res.json({
    success: true,
    message: "Recovery request rejected.",
    recoveryRequest: request,
  });
});

exports.completeRecoveryRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { txHash = "", handoverNote = "" } = req.body;

  const request = await RecoveryRequest.findById(id)
    .populate("item")
    .populate("requester", "name email emailNotifications");

  if (!request) {
    return res.status(404).json({ success: false, message: "Recovery request not found." });
  }

  if (request.owner.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Only the item owner can confirm recovery completion.",
    });
  }

  if (!["approved", "pending"].includes(request.status)) {
    return res.status(400).json({
      success: false,
      message: `Cannot complete a request with status "${request.status}".`,
    });
  }

  request.status = "completed";
  if (handoverNote) request.handoverNote = handoverNote;
  if (txHash) request.completionTxHash = txHash;
  request.completedAt = new Date();
  await request.save();

  // Close other pending requests for this item
  await RecoveryRequest.updateMany(
    {
      item: request.item._id,
      _id: { $ne: request._id },
      status: "pending",
    },
    { status: "cancelled", approvalNote: "Item was recovered by another verified request." }
  );

  const item = request.item;
  if (item) {
    item.status = "recovered";
    item.recoveryHistory.push({
      status: "recovered",
      actor: req.user._id,
      finder: request.requester._id,
      note: `Item confirmed recovered with ${request.requester.name}. ${handoverNote}`.trim(),
      txHash: txHash || "",
      timestamp: new Date(),
    });
    if (txHash && /^0x[a-fA-F0-9]{64}$/.test(txHash)) {
      item.blockchain.statusOnChain = "Recovered";
      item.blockchain.txHash = txHash;
    }
    await item.save();
  }

  await Notification.create({
    user: request.requester._id,
    type: "recovery_completed",
    title: "Item Recovery Confirmed!",
    message: `The owner confirmed successful recovery of "${item.title}" (${item.itemCode}). Thank you for using LostLink!`,
    link: `/items/${item._id}`,
    metadata: { itemId: item._id, recoveryRequestId: request._id, txHash },
  });

  if (request.requester.emailNotifications !== false) {
    const emailPayload = recoveryNotificationEmail({
      recipientName: request.requester.name,
      itemTitle: item.title,
      itemCode: item.itemCode,
      statusText: "The owner has confirmed the item has been safely recovered! Thank you for helping return it.",
      message: handoverNote,
      detailUrl: `${env.clientUrl}/items/${item._id}`,
    });
    sendMail({ to: request.requester.email, ...emailPayload }).catch(() => {});
  }

  const ownerDoc = await User.findById(request.owner).select("name");

  res.json({
    success: true,
    message: "Item recovery confirmed! Status is now Recovered.",
    recoveryRequest: request,
    ownerName: ownerDoc ? ownerDoc.name : "",
  });
});
