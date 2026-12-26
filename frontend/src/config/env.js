export const env = {
  apiUrl: (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/+$/, ""),
  contractAddress: import.meta.env.VITE_CONTRACT_ADDRESS || "",
  chainId: Number(import.meta.env.VITE_CHAIN_ID) || 11155111,
  chainName: import.meta.env.VITE_CHAIN_NAME || "Sepolia",
  explorerUrl: (import.meta.env.VITE_EXPLORER_URL || "https://sepolia.etherscan.io").replace(/\/+$/, ""),
};

export const isContractConfigured =
  /^0x[a-fA-F0-9]{40}$/.test(env.contractAddress) &&
  env.contractAddress !== "0x0000000000000000000000000000000000000000";

export const CHAIN_HEX_ID = `0x${env.chainId.toString(16)}`;
