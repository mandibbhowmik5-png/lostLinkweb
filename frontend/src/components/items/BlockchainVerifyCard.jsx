import React, { useState } from "react";
import { ShieldCheck, ExternalLink, Wallet, CheckCircle2, AlertTriangle, Copy } from "lucide-react";
import { useWeb3 } from "../../context/Web3Context";
import { useToast } from "../../context/ToastContext";
import { itemService } from "../../services/itemService";
import { env } from "../../config/env";
import {
  shortenAddress,
  shortenHash,
  getErrorMessage,
  ITEM_TYPE_TO_STATUS_CODE,
  STATUS_ENUM_TO_CODE,
} from "../../utils/format";

export function BlockchainVerifyCard({ item, isOwner, onUpdated }) {
  const {
    account,
    isConnected,
    isCorrectNetwork,
    isContractConfigured,
    connectWallet,
    switchToTargetNetwork,
    registerItemOnChain,
    updateItemStatusOnChain,
  } = useWeb3();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const bc = item?.blockchain || {};

  const copy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied.`);
    } catch {
      toast.error("Copy failed.");
    }
  };

  const ensureWalletReady = async () => {
    if (!isConnected) {
      await connectWallet();
    }
    if (!isCorrectNetwork) {
      await switchToTargetNetwork();
    }
  };

  const handleRegisterOnChain = async () => {
    setBusy(true);
    try {
      await ensureWalletReady();
      const initialStatusCode = ITEM_TYPE_TO_STATUS_CODE[item.type] ?? 0;
      toast.info("Confirm the transaction in MetaMask...");
      const receipt = await registerItemOnChain({
        itemHash: bc.itemHash,
        clientRefHash: bc.clientRefHash,
        initialStatusCode,
      });

      const res = await itemService.recordBlockchainTx(item._id, {
        action: "register",
        txHash: receipt.txHash,
        blockchainItemId: receipt.blockchainItemId,
        itemHash: bc.itemHash,
        ownerWallet: receipt.ownerWallet,
        statusOnChain: receipt.statusOnChain,
        chainId: receipt.chainId,
        contractAddress: receipt.contractAddress,
      });

      toast.success(res.message || "Item registered on Ethereum Sepolia!");
      onUpdated && onUpdated(res.item);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateStatusOnChain = async (statusLabel) => {
    if (!bc.blockchainItemId) return;
    setBusy(true);
    try {
      await ensureWalletReady();
      const code = STATUS_ENUM_TO_CODE[statusLabel];
      toast.info(`Updating on-chain status to ${statusLabel}...`);
      const receipt = await updateItemStatusOnChain({
        blockchainItemId: bc.blockchainItemId,
        newStatusCode: code,
        finderWallet: bc.finderWallet || "",
      });

      const res = await itemService.recordBlockchainTx(item._id, {
        action: statusLabel === "Recovered" ? "recovered" : "status_update",
        txHash: receipt.txHash,
        blockchainItemId: receipt.blockchainItemId,
        itemHash: bc.itemHash,
        ownerWallet: receipt.ownerWallet,
        finderWallet: receipt.finderWallet,
        statusOnChain: receipt.statusOnChain,
        chainId: receipt.chainId,
        contractAddress: receipt.contractAddress,
      });

      toast.success(`On-chain status updated to ${statusLabel}.`);
      onUpdated && onUpdated(res.item);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const explorerTx = bc.explorerUrl || (bc.txHash ? `${env.explorerUrl}/tx/${bc.txHash}` : "");

  return (
    <div className="glass-panel p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck
            className={`h-5 w-5 ${
              bc.isRegistered ? "text-emerald-400" : "text-emerald-500"
            }`}
          />
          <h3 className="font-bold text-slate-900 dark:text-white">
            Blockchain Proof
          </h3>
        </div>
        {bc.isRegistered ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
            <CheckCircle2 className="h-3 w-3" /> Verified
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
            Off-Chain Only
          </span>
        )}
      </div>

      <div className="space-y-2.5 text-xs">
        <div className="rounded-xl bg-slate-100/80 dark:bg-navy-950/70 p-3 border border-slate-200 dark:border-slate-800">
          <p className="text-slate-500 dark:text-slate-400 mb-1">Item Cryptographic Hash</p>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-slate-800 dark:text-emerald-300 truncate">
              {bc.itemHash ? shortenHash(bc.itemHash, 10) : "—"}
            </span>
            {bc.itemHash && (
              <button
                onClick={() => copy(bc.itemHash, "Item hash")}
                className="text-slate-400 hover:text-emerald-400 shrink-0"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {bc.isRegistered && (
          <>
            <div className="rounded-xl bg-slate-100/80 dark:bg-navy-950/70 p-3 border border-slate-200 dark:border-slate-800">
              <p className="text-slate-500 dark:text-slate-400 mb-1">Blockchain Item ID</p>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-slate-800 dark:text-slate-200 truncate">
                  {shortenHash(bc.blockchainItemId, 10)}
                </span>
                <button
                  onClick={() => copy(bc.blockchainItemId, "Blockchain Item ID")}
                  className="text-slate-400 hover:text-emerald-400 shrink-0"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-slate-100/80 dark:bg-navy-950/70 p-3 border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500 dark:text-slate-400 mb-1">Owner Wallet</p>
                <p className="font-mono text-slate-800 dark:text-slate-200">
                  {shortenAddress(bc.ownerWallet) || "—"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-100/80 dark:bg-navy-950/70 p-3 border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500 dark:text-slate-400 mb-1">On-Chain Status</p>
                <p className="font-semibold text-emerald-600 dark:text-emerald-300">
                  {bc.statusOnChain || "Registered"}
                </p>
              </div>
            </div>

            {bc.txHash && (
              <a
                href={explorerTx}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3 py-2.5 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 transition"
              >
                <span className="font-mono text-[11px]">
                  Tx: {shortenHash(bc.txHash, 8)}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  Sepolia Etherscan <ExternalLink className="h-3 w-3" />
                </span>
              </a>
            )}
          </>
        )}
      </div>

      {!isContractConfigured && isOwner && !bc.isRegistered && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>
            Set <code>VITE_CONTRACT_ADDRESS</code> in <code>frontend/.env</code> after
            deploying LostLinkRegistry to enable MetaMask registration.
          </p>
        </div>
      )}

      {isOwner && !bc.isRegistered && (
        <button
          onClick={handleRegisterOnChain}
          disabled={busy || !isContractConfigured}
          className="btn-primary w-full text-xs"
        >
          <Wallet className="h-4 w-4" />
          {busy
            ? "Waiting for Sepolia..."
            : isConnected
            ? "Register Item On-Chain"
            : "Connect MetaMask & Register"}
        </button>
      )}

      {isOwner && bc.isRegistered && bc.statusOnChain !== "Recovered" && (
        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Update On-Chain Status
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleUpdateStatusOnChain("Lost")}
              disabled={busy}
              className="btn-secondary py-2 text-xs"
            >
              Mark Lost
            </button>
            <button
              onClick={() => handleUpdateStatusOnChain("Recovered")}
              disabled={busy}
              className="btn-primary py-2 text-xs"
            >
              Mark Recovered
            </button>
          </div>
          {account && bc.ownerWallet && account.toLowerCase() !== bc.ownerWallet.toLowerCase() && (
            <p className="text-[11px] text-amber-500">
              Switch MetaMask to {shortenAddress(bc.ownerWallet)} to sign updates.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
