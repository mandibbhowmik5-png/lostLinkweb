import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Flag, Trash2, CheckCircle2, Search } from "lucide-react";
import { adminService } from "../../services/otherServices";
import { useToast } from "../../context/ToastContext";
import { PageLoader, Badge } from "../../components/ui/UIPrimitives";
import { formatDate, getErrorMessage } from "../../utils/format";

export function AdminReportsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [modFilter, setModFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminService.getItems({
        search,
        ...(modFilter ? { moderationStatus: modFilter } : {}),
      });
      setItems(res.items || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [modFilter]);

  const handleModerate = async (itemId, moderationStatus) => {
    try {
      const res = await adminService.moderateItem(itemId, {
        moderationStatus,
        moderationNote: `Updated to ${moderationStatus} by admin.`,
      });
      toast.success(res.message);
      setItems((prev) => prev.map((it) => (it._id === itemId ? { ...it, moderationStatus } : it)));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (itemId) => {
    if (!window.confirm("Permanently remove this fraudulent/flagged listing?")) return;
    try {
      const res = await adminService.deleteItem(itemId);
      toast.success(res.message);
      setItems((prev) => prev.filter((it) => it._id !== itemId));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Report Moderation
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Approve, flag, or permanently delete fraudulent item listings.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="flex gap-2 flex-1 min-w-[240px]"
        >
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, code, or category..."
              className="input-field pl-10"
            />
          </div>
          <button type="submit" className="btn-primary text-xs">
            Filter
          </button>
        </form>
        <select
          value={modFilter}
          onChange={(e) => setModFilter(e.target.value)}
          className="input-field w-44"
        >
          <option value="">All Statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="flagged">Flagged</option>
          <option value="removed">Removed</option>
        </select>
      </div>

      {loading ? (
        <PageLoader label="Loading listings..." />
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-navy-950/70 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Moderation</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-50/50 dark:hover:bg-navy-800/40">
                    <td className="px-4 py-3">
                      <Link
                        to={`/items/${item._id}`}
                        className="font-bold text-slate-900 dark:text-white hover:text-emerald-500"
                      >
                        {item.title}
                      </Link>
                      <p className="font-mono text-[11px] text-slate-400">
                        {item.itemCode} • {item.category}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{item.owner?.name || "—"}</p>
                      <p className="text-slate-400">{item.owner?.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={item.status} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={item.moderationStatus} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => handleModerate(item._id, "approved")}
                        className="btn-secondary py-1.5 px-2.5 text-[11px] text-emerald-500"
                        title="Approve"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleModerate(item._id, "flagged")}
                        className="btn-secondary py-1.5 px-2.5 text-[11px] text-amber-500"
                        title="Flag"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item._id)}
                        className="btn-secondary py-1.5 px-2.5 text-[11px] text-rose-500"
                        title="Delete fraudulent listing"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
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
