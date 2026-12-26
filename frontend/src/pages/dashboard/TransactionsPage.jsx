import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Link2 } from "lucide-react";
import { userService } from "../../services/otherServices";
import { PageLoader, EmptyState, Badge } from "../../components/ui/UIPrimitives";
import { formatDateTime, shortenHash } from "../../utils/format";

export function TransactionsPage() {
  const [txs, setTxs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    userService
      .getTransactions()
      .then((res) => setTxs(res.transactions || []))
      .catch(() => setTxs([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading blockchain transactions..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Blockchain Transactions
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          On-chain registration and recovery updates recorded on Ethereum Sepolia.
        </p>
      </div>

      {txs.length === 0 ? (
        <EmptyState
          icon={Link2}
          title="No on-chain transactions yet"
          description="Open any of your items and click Register Item On-Chain with MetaMask to create your first Sepolia proof."
          action={
            <Link to="/dashboard/items" className="btn-primary text-xs">
              View My Items
            </Link>
          }
        />
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-navy-950/70 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Transaction Hash</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {txs.map((tx, idx) => (
                  <tr key={`${tx.txHash}_${idx}`} className="hover:bg-slate-50/50 dark:hover:bg-navy-800/40">
                    <td className="px-4 py-3">
                      <Link
                        to={`/items/${tx.itemId}`}
                        className="font-semibold text-slate-900 dark:text-white hover:text-emerald-500"
                      >
                        {tx.itemTitle}
                      </Link>
                      <p className="font-mono text-[11px] text-slate-400">{tx.itemCode}</p>
                    </td>
                    <td className="px-4 py-3 capitalize font-medium">{tx.action.replace("_", " ")}</td>
                    <td className="px-4 py-3">
                      <Badge status={tx.statusLabel || "registered"} />
                    </td>
                    <td className="px-4 py-3">
                      {tx.explorerUrl ? (
                        <a
                          href={tx.explorerUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-emerald-600 dark:text-emerald-400 hover:underline"
                        >
                          {shortenHash(tx.txHash, 8)} <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="font-mono">{shortenHash(tx.txHash, 8)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDateTime(tx.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
