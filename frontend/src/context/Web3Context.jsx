import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ethers } from "ethers";
import contractAbi from "../contracts/LostLinkRegistryABI.json";
import { CHAIN_HEX_ID, env, isContractConfigured } from "../config/env";
import { CODE_TO_STATUS_LABEL } from "../utils/format";

const Web3Context = createContext(null);

export function Web3Provider({ children }) {
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [connecting, setConnecting] = useState(false);

  const hasMetaMask = typeof window !== "undefined" && Boolean(window.ethereum);
  const isCorrectNetwork = chainId === env.chainId;

  const syncNetwork = useCallback(async () => {
    if (!hasMetaMask) return;
    try {
      const hexChainId = await window.ethereum.request({ method: "eth_chainId" });
      setChainId(parseInt(hexChainId, 16));
    } catch {
      setChainId(null);
    }
  }, [hasMetaMask]);

  useEffect(() => {
    if (!hasMetaMask) return;

    // Restore connected account silently if previously authorized
    window.ethereum
      .request({ method: "eth_accounts" })
      .then((accounts) => {
        if (accounts && accounts.length > 0) {
          setAccount(accounts[0].toLowerCase());
        }
      })
      .catch(() => {});

    syncNetwork();

    const handleAccountsChanged = (accounts) => {
      setAccount(accounts && accounts.length > 0 ? accounts[0].toLowerCase() : "");
    };
    const handleChainChanged = (hexId) => {
      setChainId(parseInt(hexId, 16));
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [hasMetaMask, syncNetwork]);

  const switchToTargetNetwork = useCallback(async () => {
    if (!hasMetaMask) {
      throw new Error("MetaMask is not installed. Please install the MetaMask browser extension.");
    }
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: CHAIN_HEX_ID }],
      });
    } catch (err) {
      if (err.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: CHAIN_HEX_ID,
              chainName: "Ethereum Sepolia Testnet",
              nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 },
              rpcUrls: ["https://rpc.sepolia.org"],
              blockExplorerUrls: [env.explorerUrl],
            },
          ],
        });
      } else {
        throw err;
      }
    }
    await syncNetwork();
  }, [hasMetaMask, syncNetwork]);

  const connectWallet = useCallback(async () => {
    if (!hasMetaMask) {
      throw new Error("MetaMask not detected. Install MetaMask to use blockchain verification.");
    }
    setConnecting(true);
    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      if (!accounts || accounts.length === 0) {
        throw new Error("No wallet account authorized.");
      }
      const connected = accounts[0].toLowerCase();
      setAccount(connected);
      await syncNetwork();
      return connected;
    } finally {
      setConnecting(false);
    }
  }, [hasMetaMask, syncNetwork]);

  const disconnectWallet = useCallback(() => {
    setAccount("");
  }, []);

  const getContractWithSigner = useCallback(async () => {
    if (!hasMetaMask) {
      throw new Error("MetaMask is required to sign blockchain transactions.");
    }
    if (!isContractConfigured) {
      throw new Error(
        "Smart contract address is not configured. Deploy LostLinkRegistry and set VITE_CONTRACT_ADDRESS in frontend/.env."
      );
    }
    const provider = new ethers.BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();
    if (Number(network.chainId) !== env.chainId) {
      await switchToTargetNetwork();
    }
    const updatedProvider = new ethers.BrowserProvider(window.ethereum);
    const signer = await updatedProvider.getSigner();
    const contract = new ethers.Contract(env.contractAddress, contractAbi, signer);
    return { contract, signer, provider: updatedProvider };
  }, [hasMetaMask, switchToTargetNetwork]);

  const registerItemOnChain = useCallback(
    async ({ itemHash, clientRefHash, initialStatusCode }) => {
      const { contract, signer } = await getContractWithSigner();
      const ownerAddress = await signer.getAddress();
      const tx = await contract.registerItem(itemHash, clientRefHash, initialStatusCode);
      const receipt = await tx.wait();

      let blockchainItemId = "";
      for (const log of receipt.logs) {
        try {
          const parsed = contract.interface.parseLog(log);
          if (parsed && parsed.name === "ItemRegistered") {
            blockchainItemId = parsed.args.itemId;
            break;
          }
        } catch {
          // Ignore non-matching logs
        }
      }

      if (!blockchainItemId) {
        blockchainItemId = await contract.computeItemId(ownerAddress, itemHash, clientRefHash);
      }

      return {
        txHash: receipt.hash,
        blockchainItemId,
        ownerWallet: ownerAddress.toLowerCase(),
        statusOnChain: CODE_TO_STATUS_LABEL[initialStatusCode] || "Registered",
        blockNumber: receipt.blockNumber,
        chainId: env.chainId,
        contractAddress: env.contractAddress,
      };
    },
    [getContractWithSigner]
  );

  const updateItemStatusOnChain = useCallback(
    async ({ blockchainItemId, newStatusCode, finderWallet }) => {
      const { contract, signer } = await getContractWithSigner();
      const ownerAddress = await signer.getAddress();
      const targetFinder =
        finderWallet && ethers.isAddress(finderWallet)
          ? finderWallet
          : ethers.ZeroAddress;

      const tx = await contract.updateRecoveryStatus(
        blockchainItemId,
        newStatusCode,
        targetFinder
      );
      const receipt = await tx.wait();

      return {
        txHash: receipt.hash,
        blockchainItemId,
        ownerWallet: ownerAddress.toLowerCase(),
        finderWallet: targetFinder === ethers.ZeroAddress ? "" : targetFinder.toLowerCase(),
        statusOnChain: CODE_TO_STATUS_LABEL[newStatusCode] || "Registered",
        blockNumber: receipt.blockNumber,
        chainId: env.chainId,
        contractAddress: env.contractAddress,
      };
    },
    [getContractWithSigner]
  );

  const verifyItemDirect = useCallback(async (blockchainItemId, expectedHash) => {
    if (!hasMetaMask || !isContractConfigured) return null;
    const provider = new ethers.BrowserProvider(window.ethereum);
    const contract = new ethers.Contract(env.contractAddress, contractAbi, provider);
    const [exists, hashMatches, owner, statusCode, registeredAt, updatedAt] =
      await contract.verifyItem(blockchainItemId, expectedHash || ethers.ZeroHash);
    return {
      exists,
      hashMatches,
      owner,
      status: CODE_TO_STATUS_LABEL[Number(statusCode)] || "Unknown",
      registeredAt: exists ? new Date(Number(registeredAt) * 1000).toISOString() : null,
      updatedAt: exists ? new Date(Number(updatedAt) * 1000).toISOString() : null,
    };
  }, [hasMetaMask]);

  return (
    <Web3Context.Provider
      value={{
        account,
        chainId,
        connecting,
        hasMetaMask,
        isConnected: Boolean(account),
        isCorrectNetwork,
        isContractConfigured,
        connectWallet,
        disconnectWallet,
        switchToTargetNetwork,
        registerItemOnChain,
        updateItemStatusOnChain,
        verifyItemDirect,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
}

export function useWeb3() {
  return useContext(Web3Context);
}
