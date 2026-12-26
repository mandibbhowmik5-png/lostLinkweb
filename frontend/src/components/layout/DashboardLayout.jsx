import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  GitPullRequest,
  MessageSquare,
  Link2,
  UserCircle,
  Shield,
  Users,
  Flag,
  Tags,
} from "lucide-react";

const USER_NAV = [
  { to: "/dashboard", end: true, icon: LayoutDashboard, label: "Overview" },
  { to: "/dashboard/items", icon: Package, label: "My Items" },
  { to: "/dashboard/recovery", icon: GitPullRequest, label: "Recovery Requests" },
  { to: "/dashboard/messages", icon: MessageSquare, label: "Messages" },
  { to: "/dashboard/transactions", icon: Link2, label: "Transactions" },
  { to: "/dashboard/profile", icon: UserCircle, label: "Profile & Wallet" },
];

const ADMIN_NAV = [
  { to: "/admin", end: true, icon: Shield, label: "Admin Overview" },
  { to: "/admin/users", icon: Users, label: "User Management" },
  { to: "/admin/reports", icon: Flag, label: "Moderation" },
  { to: "/admin/categories", icon: Tags, label: "Categories" },
];

export function DashboardLayout({ admin = false }) {
  const links = admin ? ADMIN_NAV : USER_NAV;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-64 shrink-0">
          <div className="glass-card p-3 lg:sticky lg:top-24">
            <p className="px-3 pt-2 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {admin ? "Admin Console" : "User Dashboard"}
            </p>
            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {links.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition ${
                      isActive
                        ? "bg-gradient-to-r from-emerald-100 to-green-100 dark:from-emerald-500/20 dark:to-green-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30"
                        : "text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-navy-800 border border-transparent"
                    }`
                  }
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
