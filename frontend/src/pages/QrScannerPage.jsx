import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { QrCode, Camera, CameraOff, ArrowRight } from "lucide-react";
import { useToast } from "../context/ToastContext";

function extractItemCode(rawText) {
  const text = String(rawText || "").trim();
  const match = text.match(/\/recover\/([^/?#]+)/i);
  if (match && match[1]) return decodeURIComponent(match[1]);
  return text;
}

export function QrScannerPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const scannerRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [camError, setCamError] = useState("");

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // Ignore stop errors
      }
      scannerRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const startScanner = async () => {
    setCamError("");
    try {
      const html5QrCode = new Html5Qrcode("lostlink-qr-reader");
      scannerRef.current = html5QrCode;
      setScanning(true);

      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        async (decodedText) => {
          const code = extractItemCode(decodedText);
          await stopScanner();
          toast.success(`QR code detected: ${code}`);
          navigate(`/recover/${encodeURIComponent(code)}`);
        },
        () => {}
      );
    } catch (err) {
      setScanning(false);
      setCamError(
        err?.message || "Camera access denied or unavailable. Use manual code lookup below."
      );
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const code = extractItemCode(manualCode);
    if (!code) return;
    navigate(`/recover/${encodeURIComponent(code)}`);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
          <QrCode className="h-6 w-6" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Scan LostLink QR Tag
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Point your camera at an item's QR code to open its privacy-protected recovery page.
        </p>
      </div>

      <div className="glass-card p-6 space-y-4">
        <div
          id="lostlink-qr-reader"
          className={`w-full rounded-2xl overflow-hidden bg-slate-950/90 border border-slate-800 ${
            scanning ? "min-h-[280px]" : "min-h-[180px] flex items-center justify-center"
          }`}
        >
          {!scanning && (
            <div className="text-center p-6 text-slate-400 text-sm">
              <Camera className="h-8 w-8 mx-auto mb-2 opacity-60" />
              Camera preview is off
            </div>
          )}
        </div>

        {camError && (
          <p className="text-xs text-rose-500 bg-rose-500/10 border border-rose-500/25 rounded-xl p-3">
            {camError}
          </p>
        )}

        <div className="flex justify-center">
          {!scanning ? (
            <button onClick={startScanner} className="btn-primary">
              <Camera className="h-4 w-4" /> Start Camera Scanner
            </button>
          ) : (
            <button onClick={stopScanner} className="btn-secondary">
              <CameraOff className="h-4 w-4" /> Stop Scanner
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleManualSubmit} className="glass-card p-6 space-y-3">
        <h2 className="font-bold text-sm text-slate-900 dark:text-white">
          Or Enter Item ID / Recovery URL Manually
        </h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="e.g. LL-A1B2C3D4"
            className="input-field font-mono"
            required
          />
          <button type="submit" className="btn-primary shrink-0">
            Open <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
