import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { UploadCloud, X, ShieldCheck, Info } from "lucide-react";
import { itemService } from "../services/itemService";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../utils/format";

export function ReportItemPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const initialType = ["lost", "found", "registered"].includes(searchParams.get("type"))
    ? searchParams.get("type")
    : "lost";

  const [type, setType] = useState(initialType);
  const [categories, setCategories] = useState([]);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: "",
    category: "Electronics",
    description: "",
    brand: "",
    color: "",
    serialNumber: "",
    privateVerificationHint: "",
    eventDate: new Date().toISOString().split("T")[0],
    location: "",
    rewardNote: "",
  });

  useEffect(() => {
    itemService
      .getCategories()
      .then((res) => {
        const list = res.categories || [];
        setCategories(list);
        if (list.length > 0 && !list.find((c) => c.name === form.category)) {
          setForm((prev) => ({ ...prev, category: list[0].name }));
        }
      })
      .catch(() => {});
  }, []);

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="glass-card p-8 space-y-4">
          <ShieldCheck className="h-10 w-10 text-emerald-500 mx-auto" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Sign In Required
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Create an account or log in to report lost/found items, generate QR tags,
            and register ownership on Ethereum Sepolia.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/login" className="btn-primary">Log In</Link>
            <Link to="/register" className="btn-secondary">Create Account</Link>
          </div>
        </div>
      </div>
    );
  }

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    const merged = [...files, ...selected].slice(0, 5);
    setFiles(merged);
    setPreviews(merged.map((f) => URL.createObjectURL(f)));
  };

  const removeFile = (idx) => {
    const next = files.filter((_, i) => i !== idx);
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      files.forEach((f) => fd.append("images", f));

      let res;
      if (type === "lost") res = await itemService.createLost(fd);
      else if (type === "found") res = await itemService.createFound(fd);
      else res = await itemService.createRegistered(fd);

      toast.success(res.message || "Item report created!");
      navigate(`/items/${res.item._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Submit an Item Report
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          A unique LostLink ID, cryptographic item hash, and scannable QR code will be
          generated automatically.
        </p>
      </div>

      {/* Report type selector */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { key: "lost", title: "Lost Item", sub: "I lost something" },
          { key: "found", title: "Found Item", sub: "I found something" },
          { key: "registered", title: "Register Gear", sub: "Protect on-chain" },
        ].map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setType(opt.key)}
            className={`rounded-2xl border p-3.5 text-left transition ${
              type === opt.key
                ? "border-emerald-500 bg-emerald-500/15 shadow-glow"
                : "border-slate-200 dark:border-slate-800 glass-card hover:border-emerald-500/40"
            }`}
          >
            <p className="text-sm font-bold text-slate-900 dark:text-white">{opt.title}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{opt.sub}</p>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="glass-card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Item Name *
            </label>
            <input
              required
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder='e.g., MacBook Pro 14" Space Black'
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Category *
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            >
              {(categories.length > 0
                ? categories
                : [{ _id: "1", name: "Electronics" }, { _id: "2", name: "Wallets & IDs" }, { _id: "3", name: "Keys" }, { _id: "4", name: "Other" }]
              ).map((cat) => (
                <option key={cat._id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              {type === "found" ? "Date Found *" : type === "lost" ? "Date Lost *" : "Registration Date *"}
            </label>
            <input
              required
              type="date"
              value={form.eventDate}
              onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Location *
            </label>
            <input
              required
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g., Engineering Building Cafe"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Brand
              </label>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="Apple"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Color
              </label>
              <input
                type="text"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                placeholder="Black"
                className="input-field"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Description *
            </label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe visible traits clearly. Do not include secret serial numbers here — use the private fields below."
              className="input-field resize-none"
            />
          </div>
        </div>

        {/* Private Verification Fields */}
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 space-y-3">
          <p className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
            <Info className="h-4 w-4" />
            Private Verification Details (Never shown publicly or stored in plain text on-chain)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Serial / Identifying Number
              </label>
              <input
                type="text"
                value={form.serialNumber}
                onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                placeholder="Hashed into your on-chain proof"
                className="input-field font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Verification Question / Hint
              </label>
              <input
                type="text"
                value={form.privateVerificationHint}
                onChange={(e) => setForm({ ...form, privateVerificationHint: e.target.value })}
                placeholder="e.g., Sticker under laptop lid"
                className="input-field text-xs"
              />
            </div>
          </div>
        </div>

        {type === "lost" && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Optional Reward Note
            </label>
            <input
              type="text"
              value={form.rewardNote}
              onChange={(e) => setForm({ ...form, rewardNote: e.target.value })}
              placeholder="e.g., Coffee / small thank-you reward offered"
              className="input-field"
            />
          </div>
        )}

        {/* Images */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Item Images (Optional, up to 5 images, max 5MB each)
          </label>
          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 p-6 cursor-pointer transition bg-slate-50/50 dark:bg-navy-950/40">
            <UploadCloud className="h-8 w-8 text-emerald-500 mb-2" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Click to upload images (JPG, PNG, WebP)
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {previews.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {previews.map((src, idx) => (
                <div key={src} className="relative h-20 w-20 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="absolute top-1 right-1 h-5 w-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
          {submitting ? "Creating Report & Generating QR..." : "Submit Report & Generate QR Code"}
        </button>
      </form>
    </div>
  );
}
