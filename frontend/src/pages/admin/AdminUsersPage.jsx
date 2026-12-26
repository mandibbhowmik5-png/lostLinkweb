import React, { useEffect, useState } from "react";
import { Search, Shield, Ban, CheckCircle2 } from "lucide-react";
import { adminService } from "../../services/otherServices";
import { useToast } from "../../context/ToastContext";
import { PageLoader, Badge } from "../../components/ui/UIPrimitives";
import { formatDate, getErrorMessage, shortenAddress } from "../../utils/format";

export function AdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async (q = search) => {
    setLoading(true);
    try {
      const res = await adminService.getUsers({ search: q });
      setUsers(res.users || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load("");
  }, []);

  const toggleStatus = async (u) => {
    try {
      const res = await adminService.updateUserStatus(u._id, !u.isActive);
      toast.success(res.message);
      setUsers((prev) => prev.map((x) => (x._id === u._id ? res.user : x)));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleRole = async (u) => {
    const nextRole = u.role === "admin" ? "user" : "admin";
    if (!window.confirm(`Change ${u.name}'s role to ${nextRole}?`)) return;
    try {
      const res = await adminService.updateUserRole(u._id, nextRole);
      toast.success(res.message);
      setUsers((prev) => prev.map((x) => (x._id === u._id ? res.user : x)));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">User Management</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Review registered accounts, toggle roles, and suspend fraudulent users.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(search);
        }}
        className="flex gap-2 max-w-md"
      >
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, or wallet..."
            className="input-field pl-10"
          />
        </div>
        <button type="submit" className="btn-primary text-xs">
          Search
        </button>
      </form>

      {loading ? (
        <PageLoader label="Loading users..." />
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-navy-950/70 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Wallet</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/50 dark:hover:bg-navy-800/40">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-white">{u.name}</p>
                      <p className="text-slate-400">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-500">
                      {u.walletAddress ? shortenAddress(u.walletAddress) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={u.role === "admin" ? "completed" : "registered"}>
                        {u.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={u.isActive ? "approved" : "removed"}>
                        {u.isActive ? "Active" : "Suspended"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => toggleRole(u)}
                        className="btn-secondary py-1.5 px-2.5 text-[11px]"
                      >
                        <Shield className="h-3 w-3" /> Role
                      </button>
                      <button
                        onClick={() => toggleStatus(u)}
                        className={`btn-secondary py-1.5 px-2.5 text-[11px] ${
                          u.isActive ? "text-rose-500" : "text-emerald-500"
                        }`}
                      >
                        {u.isActive ? (
                          <>
                            <Ban className="h-3 w-3" /> Suspend
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3" /> Restore
                          </>
                        )}
                      </button>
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
