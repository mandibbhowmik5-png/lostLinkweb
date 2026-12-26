const Message = require("../models/Message");
const Item = require("../models/Item");
const Notification = require("../models/Notification");
const asyncHandler = require("../utils/asyncHandler");

exports.getConversations = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const messages = await Message.find({
    $or: [{ sender: userId }, { recipient: userId }],
  })
    .populate("item", "itemCode title type status images owner")
    .populate("sender", "name avatar walletAddress")
    .populate("recipient", "name avatar walletAddress")
    .sort({ createdAt: -1 });

  const map = new Map();

  for (const msg of messages) {
    if (!msg.item || !msg.sender || !msg.recipient) continue;
    const otherUser =
      msg.sender._id.toString() === userId.toString() ? msg.recipient : msg.sender;
    const key = `${msg.item._id.toString()}_${otherUser._id.toString()}`;

    if (!map.has(key)) {
      map.set(key, {
        key,
        item: msg.item,
        otherUser,
        lastMessage: {
          _id: msg._id,
          body: msg.body,
          sender: msg.sender._id,
          createdAt: msg.createdAt,
        },
        unreadCount: 0,
      });
    }

    if (
      msg.recipient._id.toString() === userId.toString() &&
      !msg.isRead
    ) {
      map.get(key).unreadCount += 1;
    }
  }

  res.json({
    success: true,
    conversations: Array.from(map.values()),
  });
});

exports.getThread = asyncHandler(async (req, res) => {
  const { itemId, otherUserId } = req.params;
  const userId = req.user._id;

  const messages = await Message.find({
    item: itemId,
    $or: [
      { sender: userId, recipient: otherUserId },
      { sender: otherUserId, recipient: userId },
    ],
  })
    .populate("sender", "name avatar")
    .populate("recipient", "name avatar")
    .sort({ createdAt: 1 });

  // Mark incoming messages as read
  await Message.updateMany(
    {
      item: itemId,
      sender: otherUserId,
      recipient: userId,
      isRead: false,
    },
    { isRead: true, readAt: new Date() }
  );

  res.json({
    success: true,
    messages,
  });
});

exports.sendMessage = asyncHandler(async (req, res) => {
  const { itemId, recipientId, body, recoveryRequestId = null } = req.body;

  if (recipientId === req.user._id.toString()) {
    return res.status(400).json({
      success: false,
      message: "You cannot send a message to yourself.",
    });
  }

  const item = await Item.findById(itemId).select("title itemCode");
  if (!item) {
    return res.status(404).json({ success: false, message: "Item not found." });
  }

  const message = await Message.create({
    item: item._id,
    recoveryRequest: recoveryRequestId || null,
    sender: req.user._id,
    recipient: recipientId,
    body,
  });

  await Notification.create({
    user: recipientId,
    type: "new_message",
    title: `New message from ${req.user.name}`,
    message: `Regarding "${item.title}" (${item.itemCode}): ${body.slice(0, 90)}`,
    link: "/dashboard/messages",
    metadata: { itemId: item._id, senderId: req.user._id },
  });

  const populated = await Message.findById(message._id)
    .populate("sender", "name avatar")
    .populate("recipient", "name avatar");

  res.status(201).json({
    success: true,
    message: populated,
  });
});
