const User = require("../models/User");
const Item = require("../models/Item");
const RecoveryRequest = require("../models/RecoveryRequest");
const asyncHandler = require("../utils/asyncHandler");

exports.getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const [lostCount, foundCount, registeredCount, onChainCount, recoveredCount, pendingRequests] =
    await Promise.all([
      Item.countDocuments({ owner: req.user._id, type: "lost" }),
      Item.countDocuments({ owner: req.user._id, type: "found" }),
      Item.countDocuments({ owner: req.user._id, type: "registered" }),
      Item.countDocuments({ owner: req.user._id, "blockchain.isRegistered": true }),
      Item.countDocuments({ owner: req.user._id, status: "recovered" }),
      RecoveryRequest.countDocuments({ owner: req.user._id, status: "pending" }),
    ]);

  res.json({
    success: true,
    user: user.toSafeJSON(),
    stats: {
      lostCount,
      foundCount,
      registeredCount,
      onChainCount,
      recoveredCount,
      pendingRequests,
    },
  });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, location, bio, emailNotifications, walletAddress } = req.body;
  const user = await User.findById(req.user._id);

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (location !== undefined) user.location = location;
  if (bio !== undefined) user.bio = bio;
  if (typeof emailNotifications === "boolean") {
    user.emailNotifications = emailNotifications;
  }

  if (walletAddress !== undefined) {
    const normalized = walletAddress ? walletAddress.toLowerCase() : "";
    if (normalized) {
      if (!/^0x[a-f0-9]{40}$/.test(normalized)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Ethereum wallet address format.",
        });
      }
      const existing = await User.findOne({
        walletAddress: normalized,
        _id: { $ne: user._id },
      });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: "This wallet address is already connected to another LostLink account.",
        });
      }
      user.walletAddress = normalized;
    } else {
      user.walletAddress = undefined;
    }
  }

  await user.save();

  res.json({
    success: true,
    message: "Profile updated successfully.",
    user: user.toSafeJSON(),
  });
});

exports.getMyTransactions = asyncHandler(async (req, res) => {
  const items = await Item.find({
    owner: req.user._id,
    "blockchain.isRegistered": true,
  })
    .select("itemCode title type status blockchain createdAt")
    .sort({ updatedAt: -1 });

  const transactions = [];
  for (const item of items) {
    for (const tx of item.blockchain.transactions || []) {
      transactions.push({
        itemId: item._id,
        itemCode: item.itemCode,
        itemTitle: item.title,
        blockchainItemId: item.blockchain.blockchainItemId,
        action: tx.action,
        txHash: tx.txHash,
        statusLabel: tx.statusLabel,
        fromWallet: tx.fromWallet,
        finderWallet: tx.finderWallet,
        blockNumber: tx.blockNumber,
        explorerUrl: tx.explorerUrl,
        verifiedOnServer: tx.verifiedOnServer,
        timestamp: tx.timestamp,
      });
    }
  }

  transactions.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  res.json({
    success: true,
    transactions,
  });
});
