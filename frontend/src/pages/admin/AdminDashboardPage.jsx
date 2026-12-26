import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Search,
  PackageCheck,
  CheckCircle2,
  Flag,
  ShieldCheck,
} from "lucide-react";
import { adminService } from "../../services/otherServices";
import { useToast } from "../../context/ToastContext";
import { StatCard, PageLoader, Badge } from "../../components/ui/UIPrimitives";
import { formatDateTime, getErrorMessage } from "../../utils/format";

export function AdminDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getDashboard()
      .then((res) => setData(res))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading admin overview..." />;

  const s = data?.stats || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Admin Dashboard
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Platform overview, report moderation, user management, and category controls.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard icon={Users} label="Total Users" value={s.totalUsers ?? 0} accent="cyan" />
        <StatCard icon={Search} label="Total Lost Items" value={s.totalLostItems ?? 0} accent="rose" />
        <StatCard icon={PackageCheck} label="Total Found Items" value={s.totalFoundItems ?? 0} accent="emerald" />
        <StatCard icon={CheckCircle2} label="Recovered Items" value={s.totalRecoveredItems ?? 0} accent="blue" />
        <StatCard icon={Flag} label="Pending / Flagged" value={s.pendingReports ?? 0} accent="amber" />
        <StatCard
          icon={ShieldCheck}
          label="On-Chain Verified"
          value={s.onChainItems ?? 0}
          sub={`${s.totalRecoveryRequests ?? 0} recovery requests`}
          accent="cyan"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="glass-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Recent Listings</h2>
            <Link to="/admin/reports" className="text-xs font-semibold text-emerald-500 hover:underline">
              Moderate All
            </Link>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {(data?.recentItems || []).map((item) => (
              <div key={item._id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    to={`/items/${item._id}`}
                    className="font-semibold text-slate-900 dark:text-white hover:text-emerald-500 truncate block"
                  >
                    {item.title}
                  </Link>
                  <p className="text-slate-400">
                    {item.itemCode} • {item.owner?.name} • {formatDateTime(item.createdAt)}
                  </p>
                </div>
                <Badge status={item.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Newest Users</h2>
            <Link to="/admin/users" className="text-xs font-semibold text-emerald-500 hover:underline">
              Manage Users
            </Link>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {(data?.recentUsers || []).map((u) => (
              <div key={u._id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">{u.name}</p>
                  <p className="text-slate-400 truncate">{u.email}</p>
                </div>
                <Badge status={u.role === "admin" ? "approved" : u.isActive ? "registered" : "removed"}>
                  {u.role}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
