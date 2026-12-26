import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Tag,
  MessageSquare,
  Trash2,
  Package,
  Clock,
  Lock,
  Gift,
  HandHeart,
} from "lucide-react";
import { itemService } from "../services/itemService";
import { messageService } from "../services/otherServices";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { PageLoader, Badge, Modal } from "../components/ui/UIPrimitives";
import { QrCodeCard } from "../components/items/QrCodeCard";
import { BlockchainVerifyCard } from "../components/items/BlockchainVerifyCard";
import { RecoveryRequestModal } from "../components/recovery/RecoveryRequestModal";
import { formatDate, formatDateTime, getErrorMessage, shortenHash } from "../utils/format";

export function ItemDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const toast = useToast();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  useEffect(() => {
    setLoading(true);
    itemService
      .getItemById(id)
      .then((res) => {
        setItem(res.item);
        setActiveImage(0);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
        navigate("/items");
      })
      .finally(() => setLoading(false));
  }, [id, navigate, toast]);

  if (loading) return <PageLoader label="Loading item details..." />;
  if (!item) return null;

  const ownerId = item.owner?._id || item.owner;
  const isOwner = user && ownerId && ownerId.toString() === user._id?.toString();

  const handleDelete = async () => {
    if (!window.confirm("Delete this item listing permanently? This cannot be undone.")) return;
    try {
      await itemService.deleteItem(item._id);
      toast.success("Item deleted.");
      navigate("/dashboard/items");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    setSendingMsg(true);
    try {
      await messageService.sendMessage({
        itemId: item._id,
        recipientId: ownerId,
        body: messageText.trim(),
      });
      toast.success("Message sent! View replies in Dashboard → Messages.");
      setMessageText("");
      setMessageOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSendingMsg(false);
    }
  };

  const images = item.images || [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/items"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-emerald-500 transition"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Listings
        </Link>
        {(isOwner || isAdmin) && (
          <button
            onClick={handleDelete}
            className="btn-secondary py-2 px-3 text-xs text-rose-500 hover:border-rose-500/50"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card overflow-hidden">
            <div className="relative h-72 sm:h-96 bg-slate-100 dark:bg-navy-900">
              {images[activeImage]?.url ? (
                <img
                  src={images[activeImage].url}
                  alt={item.title}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center text-slate-400">
                  <Package className="h-14 w-14 mb-2" />
                  <p className="text-sm">No image uploaded</p>
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 p-3 border-t border-slate-200 dark:border-slate-800 overflow-x-auto">
                {images.map((img, idx) => (
                  <button
                    key={img.url}
                    onClick={() => setActiveImage(idx)}
                    className={`h-16 w-16 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                      idx === activeImage ? "border-emerald-500" : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card p-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge status={item.status} />
              <span className="rounded-full bg-slate-100 dark:bg-navy-800 px-3 py-0.5 text-xs font-mono font-semibold text-slate-700 dark:text-emerald-300">
                {item.itemCode}
              </span>
              <span className="rounded-full bg-slate-100 dark:bg-navy-800 px-3 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300 uppercase">
                {item.type}
              </span>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {item.title}
              </h1>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                {item.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-3">
                <Tag className="h-4 w-4 text-emerald-500 shrink-0" />
                <div>
                  <p className="text-[11px] uppercase text-slate-400">Category</p>
                  <p className="text-sm font-semibold">{item.category}</p>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-3">
                <MapPin className="h-4 w-4 text-emerald-500 shrink-0" />
                <div>
                  <p className="text-[11px] uppercase text-slate-400">Location</p>
                  <p className="text-sm font-semibold">{item.location}</p>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-3">
                <Calendar className="h-4 w-4 text-emerald-500 shrink-0" />
                <div>
                  <p className="text-[11px] uppercase text-slate-400">Date</p>
                  <p className="text-sm font-semibold">{formatDate(item.eventDate)}</p>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-3">
                <Package className="h-4 w-4 text-emerald-500 shrink-0" />
                <div>
                  <p className="text-[11px] uppercase text-slate-400">Brand / Color</p>
                  <p className="text-sm font-semibold">
                    {[item.brand, item.color].filter(Boolean).join(" • ") || "Not specified"}
                  </p>
                </div>
              </div>
            </div>

            {item.rewardNote && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3.5 flex items-center gap-3 text-sm text-emerald-700 dark:text-emerald-300">
                <Gift className="h-5 w-5 shrink-0" />
                <span>
                  <strong>Reward note:</strong> {item.rewardNote}
                </span>
              </div>
            )}

            {(isOwner || isAdmin) && (item.serialNumber || item.privateVerificationHint) && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-4 space-y-1.5 text-xs">
                <p className="font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5" /> Private Owner-Only Details (Hidden from Public)
                </p>
                {item.serialNumber && (
                  <p className="text-slate-700 dark:text-slate-300">
                    <strong>Serial Number:</strong> {item.serialNumber}
                  </p>
                )}
                {item.privateVerificationHint && (
                  <p className="text-slate-700 dark:text-slate-300">
                    <strong>Verification Hint:</strong> {item.privateVerificationHint}
                  </p>
                )}
              </div>
            )}

            {/* Action Buttons for Non-Owners */}
            {!isOwner && item.status !== "recovered" && (
              <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                {isAuthenticated ? (
                  <>
                    <button onClick={() => setRecoveryOpen(true)} className="btn-primary">
                      <HandHeart className="h-4 w-4" />
                      {item.type === "found" ? "Claim This Item" : "I Found This Item"}
                    </button>
                    <button onClick={() => setMessageOpen(true)} className="btn-secondary">
                      <MessageSquare className="h-4 w-4" /> Contact Owner Privately
                    </button>
                  </>
                ) : (
                  <Link to="/login" className="btn-primary">
                    Log In to Submit Recovery Request or Message
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Recovery History */}
          {item.recoveryHistory?.length > 0 && (
            <div className="glass-card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-emerald-500" />
                <h2 className="font-bold text-slate-900 dark:text-white">Recovery Timeline</h2>
              </div>
              <div className="space-y-3 border-l-2 border-emerald-500/30 pl-4 ml-1.5">
                {item.recoveryHistory.map((entry, idx) => (
                  <div key={idx} className="relative text-xs">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 absolute -left-[22px] top-1" />
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge status={entry.status} />
                      <span className="text-slate-400">{formatDateTime(entry.timestamp)}</span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">{entry.note}</p>
                    {entry.txHash && (
                      <p className="mt-0.5 font-mono text-[11px] text-emerald-500">
                        Tx: {shortenHash(entry.txHash, 8)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <BlockchainVerifyCard
            item={item}
            isOwner={isOwner}
            onUpdated={(updated) => setItem(updated)}
          />
          <QrCodeCard item={item} />
          <div className="glass-card p-5 space-y-2 text-xs">
            <p className="font-bold text-slate-900 dark:text-white">Posted By</p>
            <div className="flex items-center gap-3 pt-1">
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-white font-bold">
                {item.owner?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>
              <div>
                <p className="font-semibold text-sm text-slate-900 dark:text-white">
                  {item.owner?.name || "LostLink User"}
                </p>
                {item.owner?.walletAddress && (
                  <p className="font-mono text-slate-400">{item.owner.walletAddress}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <RecoveryRequestModal
        open={recoveryOpen}
        onClose={() => setRecoveryOpen(false)}
        item={item}
      />

      <Modal open={messageOpen} onClose={() => setMessageOpen(false)} title="Send Private Message">
        <form onSubmit={handleSendMessage} className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Message the owner regarding <strong>{item.title}</strong> ({item.itemCode}).
          </p>
          <textarea
            required
            rows={4}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder="Write your message securely..."
            className="input-field resize-none"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMessageOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={sendingMsg} className="btn-primary">
              {sendingMsg ? "Sending..." : "Send Message"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
