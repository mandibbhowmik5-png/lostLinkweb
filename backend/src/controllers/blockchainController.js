const { ethers } = require("ethers");
const Item = require("../models/Item");
const env = require("../config/env");
const {
  getReadContract,
  STATUS_MAP,
  isValidAddress,
  buildExplorerAddressUrl,
  buildExplorerTxUrl,
} = require("../config/blockchain");
const asyncHandler = require("../utils/asyncHandler");

exports.getStatus = asyncHandler(async (req, res) => {
  const configured =
    Boolean(env.blockchain.rpcUrl) &&
    !env.blockchain.rpcUrl.includes("YOUR_ALCHEMY_API_KEY") &&
    isValidAddress(env.blockchain.contractAddress);

  let totalItemsOnChain = null;
  let paused = null;
  let reachable = false;

  if (configured) {
    try {
      const contract = getReadContract();
      const [total, isPaused] = await Promise.all([
        contract.totalItems(),
        contract.paused(),
      ]);
      totalItemsOnChain = Number(total);
      paused = Boolean(isPaused);
      reachable = true;
    } catch (err) {
      console.warn("Blockchain status check failed:", err.message);
    }
  }

  res.json({
    success: true,
    blockchain: {
      configured,
      reachable,
      network: "sepolia",
      chainId: env.blockchain.chainId,
      contractAddress: env.blockchain.contractAddress || "",
      contractExplorerUrl: isValidAddress(env.blockchain.contractAddress)
        ? buildExplorerAddressUrl(env.blockchain.contractAddress)
        : "",
      explorerBaseUrl: env.blockchain.explorerBaseUrl,
      totalItemsOnChain,
      paused,
    },
  });
});

exports.verifyItem = asyncHandler(async (req, res) => {
  const query = req.params.itemId.trim();
  const { expectedHash } = req.query;

  // Try matching off-chain DB record by itemCode or blockchainItemId
  const item = await Item.findOne({
    $or: [
      { itemCode: query.toUpperCase() },
      { "blockchain.blockchainItemId": query },
    ],
  }).select("itemCode title category type status blockchain createdAt");

  const targetBlockchainId = item?.blockchain?.blockchainItemId || query;
  const targetHash = expectedHash || item?.blockchain?.itemHash || ethers.ZeroHash;

  const isBytes32 = /^0x[a-fA-F0-9]{64}$/.test(targetBlockchainId);
  let onChain = null;
  let rpcAvailable = false;

  if (isBytes32) {
    const contract = getReadContract();
    if (contract) {
      rpcAvailable = true;
      try {
        const [exists, hashMatches, owner, statusCode, registeredAt, updatedAt] =
          await contract.verifyItem(targetBlockchainId, targetHash);

        onChain = {
          exists,
          hashMatches: expectedHash || item?.blockchain?.itemHash ? hashMatches : null,
          owner: exists ? owner : "",
          status: exists ? STATUS_MAP[Number(statusCode)] || "Unknown" : "",
          registeredAt: exists ? new Date(Number(registeredAt) * 1000).toISOString() : null,
          updatedAt: exists ? new Date(Number(updatedAt) * 1000).toISOString() : null,
        };
      } catch (err) {
        onChain = { error: err.message };
      }
    }
  }

  if (!item && (!onChain || !onChain.exists)) {
    return res.status(404).json({
      success: false,
      message: "No matching item found in LostLink or on the blockchain.",
      rpcAvailable,
    });
  }

  res.json({
    success: true,
    rpcAvailable,
    record: item
      ? {
          _id: item._id,
          itemCode: item.itemCode,
          title: item.title,
          category: item.category,
          type: item.type,
          status: item.status,
          blockchain: {
            isRegistered: item.blockchain.isRegistered,
            blockchainItemId: item.blockchain.blockchainItemId,
            itemHash: item.blockchain.itemHash,
            ownerWallet: item.blockchain.ownerWallet,
            txHash: item.blockchain.txHash,
            statusOnChain: item.blockchain.statusOnChain,
            explorerUrl: item.blockchain.txHash
              ? buildExplorerTxUrl(item.blockchain.txHash)
              : "",
            verifiedOnServer: item.blockchain.verifiedOnServer,
            registeredAt: item.blockchain.registeredAt,
          },
        }
      : null,
    onChain,
  });
});
