import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  ShieldCheck,
  CheckCircle2,
  GitPullRequest,
  PlusCircle,
  Bell,
  CheckCheck,
} from "lucide-react";
import { userService, notificationService } from "../../services/otherServices";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { StatCard, PageLoader } from "../../components/ui/UIPrimitives";
import { formatDateTime, getErrorMessage } from "../../utils/format";

export function DashboardOverviewPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [profileRes, notifRes] = await Promise.all([
        userService.getProfile(),
        notificationService.getAll(),
      ]);
      setStats(profileRes.stats);
      setNotifications(notifRes.notifications || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkAllRead = async () => {
    await notificationService.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    toast.success("All notifications marked as read.");
  };

  const handleResendVerify = async () => {
    try {
      const res = await authService.resendVerification();
      toast.success(res.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading dashboard..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage your items, recovery requests, messages, and Sepolia transactions.
          </p>
        </div>
        <Link to="/report" className="btn-primary text-xs shrink-0">
          <PlusCircle className="h-4 w-4" /> New Report / Register
        </Link>
      </div>

      {!user?.isEmailVerified && (
        <div className="glass-card border-amber-500/40 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-amber-700 dark:text-amber-200">
            <strong>Email not verified yet.</strong> Verify your email to ensure you receive recovery alerts.
          </p>
          <button onClick={handleResendVerify} className="btn-secondary py-1.5 px-3 text-xs">
            Resend Verification Email
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Package}
          label="My Lost / Found"
          value={(stats?.lostCount || 0) + (stats?.foundCount || 0)}
          sub={`${stats?.lostCount || 0} lost • ${stats?.foundCount || 0} found`}
          accent="blue"
        />
        <StatCard
          icon={ShieldCheck}
          label="On-Chain Items"
          value={stats?.onChainCount || 0}
          sub={`${stats?.registeredCount || 0} registered gear`}
          accent="cyan"
        />
        <StatCard
          icon={GitPullRequest}
          label="Pending Requests"
          value={stats?.pendingRequests || 0}
          sub="Awaiting your review"
          accent="amber"
        />
        <StatCard
          icon={CheckCircle2}
          label="Recovered"
          value={stats?.recoveredCount || 0}
          sub="Confirmed returns"
          accent="emerald"
        />
      </div>

      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-emerald-500" />
            <h2 className="font-bold text-slate-900 dark:text-white">Recent Notifications</h2>
          </div>
          {notifications.some((n) => !n.isRead) && (
            <button
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-500 hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
            No notifications yet. Recovery updates, messages, and blockchain confirmations will appear here.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {notifications.slice(0, 8).map((n) => (
              <Link
                key={n._id}
                to={n.link || "/dashboard"}
                className={`block py-3 transition hover:bg-slate-50/70 dark:hover:bg-navy-800/40 px-2 rounded-lg ${
                  !n.isRead ? "bg-emerald-500/5" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {!n.isRead && (
                      <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 mr-2" />
                    )}
                    {n.title}
                  </p>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {formatDateTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{n.message}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
