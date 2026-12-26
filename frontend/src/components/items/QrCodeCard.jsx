import React from "react";
import { Download, ExternalLink, QrCode, Copy } from "lucide-react";
import { Link } from "react-router-dom";
import { useToast } from "../../context/ToastContext";

export function QrCodeCard({ item }) {
  const toast = useToast();
  const recoveryUrl =
    item?.recoveryPageUrl || `${window.location.origin}/recover/${item?.itemCode}`;

  const handleDownload = () => {
    if (!item?.qrCodeDataUrl) return;
    const link = document.createElement("a");
    link.href = item.qrCodeDataUrl;
    link.download = `LostLink-${item.itemCode}.png`;
    link.click();
    toast.success("QR code image downloaded.");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(recoveryUrl);
      toast.success("Recovery link copied to clipboard.");
    } catch {
      toast.error("Failed to copy link.");
    }
  };

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <QrCode className="h-5 w-5 text-emerald-500" />
        <h3 className="font-bold text-slate-900 dark:text-white">Recovery QR Code</h3>
      </div>

      {item?.qrCodeDataUrl ? (
        <div className="bg-white rounded-2xl p-4 inline-flex items-center justify-center border border-slate-200 mx-auto w-full">
          <img
            src={item.qrCodeDataUrl}
            alt={`QR Code for ${item.itemCode}`}
            className="h-44 w-44 object-contain"
          />
        </div>
      ) : (
        <div className="h-44 rounded-2xl border border-dashed border-slate-700 flex items-center justify-center text-xs text-slate-500">
          QR code unavailable
        </div>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Print or save this QR tag on your belonging. Finders can scan it to open the
        public recovery page without exposing your private details.
      </p>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={handleDownload} className="btn-primary py-2 text-xs">
          <Download className="h-3.5 w-3.5" /> Download
        </button>
        <button onClick={handleCopy} className="btn-secondary py-2 text-xs">
          <Copy className="h-3.5 w-3.5" /> Copy Link
        </button>
      </div>

      <Link
        to={`/recover/${item.itemCode}`}
        className="flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
      >
        Preview Public Recovery Page <ExternalLink className="h-3 w-3" />
      </Link>
    </div>
  );
}
