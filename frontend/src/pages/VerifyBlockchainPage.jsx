import React, { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { ShieldCheck, Search, ExternalLink, CheckCircle2, XCircle, Blocks } from "lucide-react";
import { blockchainApiService } from "../services/otherServices";
import { getErrorMessage, shortenAddress, shortenHash, formatDateTime } from "../utils/format";

export function VerifyBlockchainPage() {
  const [searchParams] = useSearchParams();
  const [itemId, setItemId] = useState(searchParams.get("itemId") || "");
  const [expectedHash, setExpectedHash] = useState("");
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    blockchainApiService
      .getStatus()
      .then((res) => setStatus(res.blockchain))
      .catch(() => {});
  }, []);

  const runVerify = async (targetId, hashVal) => {
    if (!targetId.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await blockchainApiService.verifyItem(targetId.trim(), hashVal.trim() || undefined);
      setResult(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = searchParams.get("itemId");
    if (initial) {
      runVerify(initial, "");
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    runVerify(itemId, expectedHash);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
          <Blocks className="h-6 w-6" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Blockchain Ownership Verification
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
          Verify any LostLink item ID (<code>LL-XXXXXXXX</code>) or on-chain{" "}
          <code>bytes32</code> ID against the Ethereum Sepolia LostLinkRegistry contract.
        </p>
      </div>

      {/* Contract Status Banner */}
      {status && (
        <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                status.reachable ? "bg-emerald-400" : status.configured ? "bg-amber-400" : "bg-slate-400"
              }`}
            />
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {status.reachable
                ? `Connected to Sepolia (${status.totalItemsOnChain ?? 0} on-chain records)`
                : "Sepolia RPC not configured on server (showing DB records)"}
            </span>
          </div>
          {status.contractExplorerUrl && (
            <a
              href={status.contractExplorerUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
            >
              Contract: {shortenAddress(status.contractAddress)} <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="glass-card p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            LostLink Item Code or On-Chain Bytes32 Item ID *
          </label>
          <input
            required
            type="text"
            value={itemId}
            onChange={(e) => setItemId(e.target.value)}
            placeholder="LL-A1B2C3D4 or 0x..."
            className="input-field font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Expected Item Hash (Optional integrity check)
          </label>
          <input
            type="text"
            value={expectedHash}
            onChange={(e) => setExpectedHash(e.target.value)}
            placeholder="0x..."
            className="input-field font-mono"
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full sm:w-auto">
          <Search className="h-4 w-4" />
          {loading ? "Verifying..." : "Verify Item Ownership"}
        </button>
      </form>

      {error && (
        <div className="glass-card border-rose-500/40 bg-rose-500/10 p-5 flex items-center gap-3 text-sm text-rose-600 dark:text-rose-300">
          <XCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="glass-panel p-6 space-y-5 animate-slide-up">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2 text-emerald-500">
              <CheckCircle2 className="h-5 w-5" />
              <h2 className="font-bold text-slate-900 dark:text-white">Verification Result</h2>
            </div>
            {result.record?._id && (
              <Link to={`/items/${result.record._id}`} className="btn-secondary py-1.5 px-3 text-xs">
                Open Item Page
              </Link>
            )}
          </div>

          {result.onChain && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2 text-xs">
              <p className="font-bold text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" /> Live Ethereum Sepolia Contract Check
              </p>
              {result.onChain.error ? (
                <p className="text-rose-400">{result.onChain.error}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <p>Exists on-chain: <strong>{result.onChain.exists ? "Yes" : "No"}</strong></p>
                  {result.onChain.hashMatches !== null && (
                    <p>
                      Hash Integrity:{" "}
                      <strong className={result.onChain.hashMatches ? "text-emerald-400" : "text-rose-400"}>
                        {result.onChain.hashMatches ? "MATCH" : "MISMATCH"}
                      </strong>
                    </p>
                  )}
                  <p className="font-mono">Owner: {shortenAddress(result.onChain.owner)}</p>
                  <p>Status: <strong>{result.onChain.status}</strong></p>
                  <p>Registered: {formatDateTime(result.onChain.registeredAt)}</p>
                  <p>Last Updated: {formatDateTime(result.onChain.updatedAt)}</p>
                </div>
              )}
            </div>
          )}

          {result.record && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-100/80 dark:bg-navy-950/70 p-3 border border-slate-200 dark:border-slate-800">
                <p className="text-slate-400">Item Title</p>
                <p className="font-bold text-sm mt-0.5">{result.record.title}</p>
              </div>
              <div className="rounded-xl bg-slate-100/80 dark:bg-navy-950/70 p-3 border border-slate-200 dark:border-slate-800">
                <p className="text-slate-400">LostLink Code</p>
                <p className="font-mono font-bold text-sm mt-0.5">{result.record.itemCode}</p>
              </div>
              <div className="rounded-xl bg-slate-100/80 dark:bg-navy-950/70 p-3 border border-slate-200 dark:border-slate-800">
                <p className="text-slate-400">Stored Item Hash</p>
                <p className="font-mono mt-0.5">{shortenHash(result.record.blockchain?.itemHash, 10) || "—"}</p>
              </div>
              <div className="rounded-xl bg-slate-100/80 dark:bg-navy-950/70 p-3 border border-slate-200 dark:border-slate-800">
                <p className="text-slate-400">Transaction Hash</p>
                {result.record.blockchain?.explorerUrl ? (
                  <a
                    href={result.record.blockchain.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-emerald-500 hover:underline inline-flex items-center gap-1 mt-0.5"
                  >
                    {shortenHash(result.record.blockchain.txHash, 8)} <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <p className="mt-0.5 text-slate-400">Not registered on-chain yet</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
