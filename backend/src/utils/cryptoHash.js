const { ethers } = require("ethers");

/**
 * Generates deterministic, non-PII canonical hash for on-chain registration.
 * Matches frontend `computeItemHash` so owner can verify hash integrity independently.
 */
function computeItemHash({ itemCode, title, category, brand = "", color = "", serialNumber = "", eventDate }) {
  const normalizedDate = eventDate
    ? new Date(eventDate).toISOString().split("T")[0]
    : "";

  const canonical = [
    String(itemCode || "").trim().toUpperCase(),
    String(title || "").trim().toLowerCase(),
    String(category || "").trim().toLowerCase(),
    String(brand || "").trim().toLowerCase(),
    String(color || "").trim().toLowerCase(),
    String(serialNumber || "").trim().toUpperCase(),
    normalizedDate,
  ].join("|");

  return ethers.keccak256(ethers.toUtf8Bytes(canonical));
}

function computeClientRefHash(itemCode) {
  return ethers.keccak256(ethers.toUtf8Bytes(String(itemCode || "").trim().toUpperCase()));
}

module.exports = {
  computeItemHash,
  computeClientRefHash,
};
