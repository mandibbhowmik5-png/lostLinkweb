import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GitPullRequest, CheckCircle2, XCircle, MessageSquare } from "lucide-react";
import { recoveryService } from "../../services/otherServices";
import { useAuth } from "../../context/AuthContext";
import { useWeb3 } from "../../context/Web3Context";
import { useToast } from "../../context/ToastContext";
import { itemService } from "../../services/itemService";
import { Badge, PageLoader, EmptyState } from "../../components/ui/UIPrimitives";
import { formatDateTime, getErrorMessage, shortenAddress } from "../../utils/format";

export function RecoveryRequestsPage() {
  const { user } = useAuth();
  const { isConnected, isCorrectNetwork, connectWallet, switchToTargetNetwork, updateItemStatusOnChain } = useWeb3();
  const toast = useToast();
  const [scope, setScope] = useState("all");
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await recoveryService.getRequests({ scope });
      setRequests(res.requests || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [scope]);

  const handleApprove = async (reqItem) => {
    setBusyId(reqItem._id);
    try {
      await recoveryService.approve(reqItem._id, {
        approvalNote: "Verified. Please message me to arrange a safe handover.",
      });
      toast.success("Recovery request approved! You can now chat privately.");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  const handleReject = async (reqItem) => {
    if (!window.confirm("Decline this recovery request?")) return;
    setBusyId(reqItem._id);
    try {
      await recoveryService.reject(reqItem._id, {
        approvalNote: "Could not verify ownership/details.",
      });
      toast.info("Recovery request rejected.");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  const handleComplete = async (reqItem) => {
    setBusyId(reqItem._id);
    try {
      let txHash = "";
      const item = reqItem.item;

      // Optionally update on-chain status to Recovered if registered
      if (item?.blockchain?.isRegistered && item?.blockchain?.blockchainItemId) {
        const shouldChain = window.confirm(
          "This item is registered on Sepolia. Mark it Recovered on-chain with MetaMask too? (Click Cancel to only update the database.)"
        );
        if (shouldChain) {
          if (!isConnected) await connectWallet();
          if (!isCorrectNetwork) await switchToTargetNetwork();
          const receipt = await updateItemStatusOnChain({
            blockchainItemId: item.blockchain.blockchainItemId,
            newStatusCode: 4, // Recovered
            finderWallet: reqItem.finderWallet || "",
          });
          txHash = receipt.txHash;
          await itemService.recordBlockchainTx(item._id, {
            action: "recovered",
            txHash: receipt.txHash,
            blockchainItemId: receipt.blockchainItemId,
            itemHash: item.blockchain.itemHash,
            ownerWallet: receipt.ownerWallet,
            finderWallet: reqItem.finderWallet || "",
            statusOnChain: "Recovered",
            chainId: receipt.chainId,
            contractAddress: receipt.contractAddress,
          });
        }
      }

      await recoveryService.complete(reqItem._id, {
        txHash,
        handoverNote: "Item confirmed returned safely.",
      });
      toast.success("Item confirmed recovered!");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Recovery Requests
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Review finder reports, verify ownership claims, and confirm safe returns.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: "All Requests" },
          { key: "incoming", label: "Received (My Items)" },
          { key: "outgoing", label: "Sent by Me" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setScope(t.key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              scope === t.key
                ? "bg-gradient-to-r from-emerald-500 to-green-600 text-white"
                : "glass-card text-slate-600 dark:text-slate-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader label="Loading recovery requests..." />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={GitPullRequest}
          title="No recovery requests yet"
          description="When someone reports finding your item or claims a found listing, requests will appear here."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => {
            const isItemOwner = r.owner?._id === user?._id;
            return (
              <div key={r._id} className="glass-card p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge status={r.status} />
                      <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                        {r.item?.itemCode}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatDateTime(r.createdAt)}
                      </span>
                    </div>
                    <Link
                      to={`/items/${r.item?._id}`}
                      className="mt-1.5 block text-lg font-bold text-slate-900 dark:text-white hover:text-emerald-500 transition"
                    >
                      {r.item?.title || "Item"}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {isItemOwner
                        ? `From: ${r.requester?.name}`
                        : `Owner: ${r.owner?.name}`}
                      {r.finderWallet && ` • Wallet: ${shortenAddress(r.finderWallet)}`}
                    </p>
                  </div>
                  <Link
                    to="/dashboard/messages"
                    className="btn-secondary py-1.5 px-3 text-xs shrink-0"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Message
                  </Link>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 p-3.5 text-sm text-slate-700 dark:text-slate-200 space-y-1.5">
                  <p>{r.message}</p>
                  {r.proofDetails && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <strong>Proof / Details:</strong> {r.proofDetails}
                    </p>
                  )}
                  {r.foundLocation && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <strong>Found Location:</strong> {r.foundLocation}
                    </p>
                  )}
                </div>

                {isItemOwner && r.status === "pending" && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={busyId === r._id}
                      onClick={() => handleApprove(r)}
                      className="btn-primary py-2 px-4 text-xs"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Verify & Approve
                    </button>
                    <button
                      disabled={busyId === r._id}
                      onClick={() => handleReject(r)}
                      className="btn-secondary py-2 px-4 text-xs text-rose-500"
                    >
                      <XCircle className="h-4 w-4" /> Decline
                    </button>
                  </div>
                )}

                {isItemOwner && r.status === "approved" && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={busyId === r._id}
                      onClick={() => handleComplete(r)}
                      className="btn-primary py-2 px-4 text-xs"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Confirm Item Recovered
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
