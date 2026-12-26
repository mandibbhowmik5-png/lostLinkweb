const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");
const env = require("./env");

const DEFAULT_ABI = [
  "function contractOwner() view returns (address)",
  "function paused() view returns (bool)",
  "function totalItems() view returns (uint256)",
  "function computeItemId(address owner, bytes32 itemHash, bytes32 clientRefHash) pure returns (bytes32)",
  "function registerItem(bytes32 itemHash, bytes32 clientRefHash, uint8 initialStatus) returns (bytes32)",
  "function updateRecoveryStatus(bytes32 itemId, uint8 newStatus, address finderAddress)",
  "function transferItemOwnership(bytes32 itemId, address newOwner)",
  "function verifyItem(bytes32 itemId, bytes32 expectedHash) view returns (bool exists, bool hashMatches, address owner, uint8 status, uint256 registeredAt, uint256 updatedAt)",
  "function verifyOwnership(bytes32 itemId, address claimedOwner) view returns (bool)",
  "function getItem(bytes32 itemId) view returns (tuple(bytes32 itemId, bytes32 itemHash, address owner, address finder, uint8 status, uint256 registeredAt, uint256 updatedAt, bool exists))",
  "function isHashRegistered(bytes32 itemHash) view returns (bool)",
  "function getItemsByOwner(address owner) view returns (bytes32[])",
  "event ItemRegistered(bytes32 indexed itemId, bytes32 indexed itemHash, address indexed owner, uint8 status, uint256 timestamp)",
  "event ItemStatusUpdated(bytes32 indexed itemId, uint8 previousStatus, uint8 newStatus, address indexed updatedBy, address finder, uint256 timestamp)",
  "event ItemOwnershipTransferred(bytes32 indexed itemId, address indexed previousOwner, address indexed newOwner, uint256 timestamp)",
];

const STATUS_MAP = {
  0: "Registered",
  1: "Lost",
  2: "Found",
  3: "RecoveryPending",
  4: "Recovered",
};

function loadAbi() {
  const abiPath = path.join(__dirname, "..", "contracts", "LostLinkRegistryABI.json");
  if (fs.existsSync(abiPath)) {
    try {
      return JSON.parse(fs.readFileSync(abiPath, "utf8"));
    } catch {
      return DEFAULT_ABI;
    }
  }
  return DEFAULT_ABI;
}

const isValidAddress = (addr) =>
  typeof addr === "string" &&
  ethers.isAddress(addr) &&
  addr !== ethers.ZeroAddress;

function getReadProvider() {
  if (!env.blockchain.rpcUrl || env.blockchain.rpcUrl.includes("YOUR_ALCHEMY_API_KEY")) {
    return null;
  }
  return new ethers.JsonRpcProvider(env.blockchain.rpcUrl, env.blockchain.chainId);
}

function getReadContract() {
  const provider = getReadProvider();
  if (!provider || !isValidAddress(env.blockchain.contractAddress)) {
    return null;
  }
  return new ethers.Contract(env.blockchain.contractAddress, loadAbi(), provider);
}

function buildExplorerTxUrl(txHash) {
  if (!txHash) return "";
  return `${env.blockchain.explorerBaseUrl}/tx/${txHash}`;
}

function buildExplorerAddressUrl(address) {
  if (!address) return "";
  return `${env.blockchain.explorerBaseUrl}/address/${address}`;
}

/**
 * Verifies a transaction receipt on-chain (read-only) to confirm status,
 * target contract address, and decode LostLinkRegistry events.
 */
async function verifyTransactionReceipt(txHash) {
  const provider = getReadProvider();
  if (!provider) {
    return {
      configured: false,
      verified: false,
      reason: "Server RPC URL is not configured.",
    };
  }

  const receipt = await provider.getTransactionReceipt(txHash);
  if (!receipt) {
    return {
      configured: true,
      verified: false,
      reason: "Transaction receipt not found or not yet mined.",
    };
  }

  if (receipt.status !== 1) {
    return {
      configured: true,
      verified: false,
      reason: "Transaction reverted on-chain.",
    };
  }

  const expectedContract = env.blockchain.contractAddress.toLowerCase();
  if (
    isValidAddress(env.blockchain.contractAddress) &&
    receipt.to &&
    receipt.to.toLowerCase() !== expectedContract
  ) {
    return {
      configured: true,
      verified: false,
      reason: "Transaction target does not match the configured LostLinkRegistry contract.",
    };
  }

  const iface = new ethers.Interface(loadAbi());
  const events = [];
  for (const log of receipt.logs) {
    if (
      isValidAddress(env.blockchain.contractAddress) &&
      log.address.toLowerCase() !== expectedContract
    ) {
      continue;
    }
    try {
      const parsed = iface.parseLog(log);
      if (parsed) {
        events.push({
          name: parsed.name,
          args: parsed.args,
        });
      }
    } catch {
      // Ignore unrelated logs
    }
  }

  return {
    configured: true,
    verified: true,
    blockNumber: receipt.blockNumber,
    from: receipt.from,
    to: receipt.to,
    events,
  };
}

module.exports = {
  STATUS_MAP,
  loadAbi,
  isValidAddress,
  getReadProvider,
  getReadContract,
  buildExplorerTxUrl,
  buildExplorerAddressUrl,
  verifyTransactionReceipt,
};
