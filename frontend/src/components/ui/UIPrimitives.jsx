import React from "react";
import { Loader2 } from "lucide-react";

export function Spinner({ size = "md", className = "" }) {
  const sizes = {
    sm: "h-4 w-4",
    md: "h-7 w-7",
    lg: "h-10 w-10",
  };
  return (
    <Loader2
      className={`animate-spin text-emerald-500 ${sizes[size] || sizes.md} ${className}`}
    />
  );
}

export function PageLoader({ label = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500 dark:text-slate-400">
      <Spinner size="lg" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

const STATUS_STYLES = {
  lost: "bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30",
  found: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  registered: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
  recovery_pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  recovered: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  approved: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  rejected: "bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30",
  completed: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  cancelled: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30",
  flagged: "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30",
  removed: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  default: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30",
};

const LABEL_MAP = {
  recovery_pending: "Recovery Pending",
  registered: "Registered",
  lost: "Lost",
  found: "Found",
  recovered: "Recovered",
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  completed: "Completed",
  cancelled: "Cancelled",
  flagged: "Flagged",
  removed: "Removed",
};

export function Badge({ status, children, className = "" }) {
  const key = (status || "default").toLowerCase();
  const styles = STATUS_STYLES[key] || STATUS_STYLES.default;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${styles} ${className}`}
    >
      {children || LABEL_MAP[key] || status}
    </span>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = "max-w-lg" }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} glass-card p-6 max-h-[90vh] overflow-y-auto shadow-2xl border-slate-200 dark:border-slate-700/80 animate-slide-up`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="glass-card flex flex-col items-center justify-center text-center py-14 px-6">
      {Icon && (
        <div className="mb-4 rounded-2xl bg-emerald-500/10 p-4 text-emerald-500 border border-emerald-500/20">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-5">
          {description}
        </p>
      )}
      {action}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, accent = "cyan", sub }) {
  const accentClasses = {
    cyan: "from-emerald-500/15 to-blue-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
    blue: "from-blue-500/15 to-indigo-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25",
    emerald: "from-emerald-500/15 to-teal-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
    rose: "from-rose-500/15 to-pink-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25",
    amber: "from-amber-500/15 to-orange-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
  };
  return (
    <div className="glass-card p-5 transition hover:-translate-y-0.5 hover:border-emerald-500/40">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {value}
          </p>
          {sub && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`rounded-xl border bg-gradient-to-br p-2.5 ${
              accentClasses[accent] || accentClasses.cyan
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
