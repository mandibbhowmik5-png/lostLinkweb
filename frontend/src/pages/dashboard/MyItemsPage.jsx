import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, PlusCircle } from "lucide-react";
import { itemService } from "../../services/itemService";
import { ItemCard } from "../../components/items/ItemCard";
import { PageLoader, EmptyState } from "../../components/ui/UIPrimitives";

export function MyItemsPage() {
  const [tab, setTab] = useState("all");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    itemService
      .getItems({ mine: "true", limit: 50, ...(tab !== "all" ? { type: tab } : {}) })
      .then((res) => setItems(res.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [tab]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">My Items</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track your lost reports, found reports, and blockchain-registered belongings.
          </p>
        </div>
        <Link to={`/report${tab !== "all" ? `?type=${tab}` : ""}`} className="btn-primary text-xs">
          <PlusCircle className="h-4 w-4" /> Add Item
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: "All Items" },
          { key: "lost", label: "My Lost Items" },
          { key: "found", label: "My Found Items" },
          { key: "registered", label: "My Registered Items" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === t.key
                ? "bg-gradient-to-r from-emerald-500 to-green-600 text-white"
                : "glass-card text-slate-600 dark:text-slate-300 hover:border-emerald-500/40"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader label="Loading your items..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No items in this view yet"
          description="Create a lost item report, report something you found, or register a valuable item with a QR code."
          action={
            <Link to="/report" className="btn-primary text-xs">
              Report / Register Item
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {items.map((item) => (
            <ItemCard key={item._id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
