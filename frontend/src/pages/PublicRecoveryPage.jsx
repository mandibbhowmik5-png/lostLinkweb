import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ShieldCheck, Lock, HandHeart, ExternalLink, MapPin, Calendar, Package } from "lucide-react";
import { itemService } from "../services/itemService";
import { useAuth } from "../context/AuthContext";
import { Badge, PageLoader } from "../components/ui/UIPrimitives";
import { RecoveryRequestModal } from "../components/recovery/RecoveryRequestModal";
import { formatDate, shortenHash } from "../utils/format";

export function PublicRecoveryPage() {
  const { itemId } = useParams();
  const { isAuthenticated, user } = useAuth();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    itemService
      .getPublicItem(itemId)
      .then((res) => setItem(res.item))
      .catch((err) =>
        setError(err?.response?.data?.message || "No item found for this recovery QR code.")
      )
      .finally(() => setLoading(false));
  }, [itemId]);

  if (loading) return <PageLoader label="Verifying QR recovery tag..." />;

  if (error || !item) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <div className="glass-card p-8 space-y-4">
          <Package className="h-12 w-12 text-rose-400 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Recovery Code Not Found
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{error}</p>
          <Link to="/scan" className="btn-primary inline-flex">
            Scan Another Code
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = user && item.owner?._id === user._id;

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
      <div className="glass-panel p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            LostLink Public Recovery Page
          </div>
          <Badge status={item.status} />
        </div>

        <div className="flex flex-col sm:flex-row gap-5">
          <div className="sm:w-44 h-44 rounded-2xl overflow-hidden bg-slate-100 dark:bg-navy-900 shrink-0 border border-slate-200 dark:border-slate-800">
            {item.images?.[0]?.url ? (
              <img src={item.images[0].url} alt={item.title} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-slate-400">
                <Package className="h-10 w-10" />
              </div>
            )}
          </div>
          <div className="space-y-2 flex-1">
            <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
              ID: {item.itemCode}
            </p>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {item.title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {item.description}
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-emerald-500" /> {item.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-emerald-500" /> {formatDate(item.eventDate)}
              </span>
            </div>
          </div>
        </div>

        {/* Privacy Notice */}
        <div className="rounded-xl bg-slate-100/80 dark:bg-navy-950/70 border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300">
          <Lock className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
          <p>
            <strong>Privacy Protected:</strong> Personal phone numbers, emails, serial
            numbers, and verification hints are intentionally hidden from this public page.
          </p>
        </div>

        {/* Blockchain badge */}
        {item.blockchain?.isRegistered && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" /> Ownership Registered on Sepolia
              </p>
              <p className="font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                Hash: {shortenHash(item.blockchain.itemHash, 10)}
              </p>
            </div>
            {item.blockchain.explorerUrl && (
              <a
                href={item.blockchain.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                View on Etherscan <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        {/* Finder CTA */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
          {item.status === "recovered" ? (
            <p className="text-sm font-semibold text-emerald-500">
              This item has already been confirmed as recovered!
            </p>
          ) : isOwner ? (
            <Link to={`/items/${item._id}`} className="btn-primary">
              Manage Your Item
            </Link>
          ) : isAuthenticated ? (
            <button onClick={() => setModalOpen(true)} className="btn-primary">
              <HandHeart className="h-4 w-4" /> I Found This Item — Notify Owner
            </button>
          ) : (
            <Link to="/login" state={{ from: { pathname: `/recover/${item.itemCode}` } }} className="btn-primary">
              Sign In to Notify the Owner Safely
            </Link>
          )}
          <Link to={`/verify?itemId=${encodeURIComponent(item.itemCode)}`} className="btn-secondary text-xs">
            Verify On-Chain
          </Link>
        </div>
      </div>

      <RecoveryRequestModal open={modalOpen} onClose={() => setModalOpen(false)} item={item} />
    </div>
  );
}
