import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, PlusCircle, PackageSearch, ShieldCheck } from "lucide-react";
import { itemService } from "../services/itemService";
import { ItemCard } from "../components/items/ItemCard";
import { PageLoader, EmptyState } from "../components/ui/UIPrimitives";

export function ItemsListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    type: searchParams.get("type") || "",
    category: searchParams.get("category") || "all",
    status: searchParams.get("status") || "all",
    search: searchParams.get("search") || "",
    location: searchParams.get("location") || "",
    verifiedOnly: searchParams.get("verifiedOnly") === "true",
    page: Number(searchParams.get("page")) || 1,
  });

  useEffect(() => {
    itemService.getCategories().then((res) => setCategories(res.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {
      page: filters.page,
      limit: 12,
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.category !== "all" ? { category: filters.category } : {}),
      ...(filters.status !== "all" ? { status: filters.status } : {}),
      ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
      ...(filters.location.trim() ? { location: filters.location.trim() } : {}),
      ...(filters.verifiedOnly ? { verifiedOnly: "true" } : {}),
    };

    itemService
      .getItems(params)
      .then((res) => {
        if (!active) return;
        setItems(res.items || []);
        setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters]);

  const updateFilter = (patch) => {
    const next = { ...filters, ...patch, page: patch.page ?? 1 };
    setFilters(next);
    const sp = new URLSearchParams();
    if (next.type) sp.set("type", next.type);
    if (next.category !== "all") sp.set("category", next.category);
    if (next.status !== "all") sp.set("status", next.status);
    if (next.search) sp.set("search", next.search);
    if (next.location) sp.set("location", next.location);
    if (next.verifiedOnly) sp.set("verifiedOnly", "true");
    if (next.page > 1) sp.set("page", String(next.page));
    setSearchParams(sp, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Lost & Found Directory
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Search reported lost items, found belongings, and on-chain registered valuables.
          </p>
        </div>
        <Link to="/report" className="btn-primary text-xs shrink-0">
          <PlusCircle className="h-4 w-4" /> Submit Report
        </Link>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            { value: "", label: "All Listings" },
            { value: "lost", label: "Lost Items" },
            { value: "found", label: "Found Items" },
            { value: "registered", label: "Registered Gear" },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => updateFilter({ type: tab.value })}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                filters.type === tab.value
                  ? "bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-md shadow-emerald-500/20"
                  : "bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-navy-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => updateFilter({ search: e.target.value })}
              placeholder="Search by title, description, brand, or ID (LL-...)"
              className="input-field pl-10"
            />
          </div>

          <select
            value={filters.category}
            onChange={(e) => updateFilter({ category: e.target.value })}
            className="input-field"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={filters.location}
            onChange={(e) => updateFilter({ location: e.target.value })}
            placeholder="Filter by location..."
            className="input-field"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={filters.verifiedOnly}
                onChange={(e) => updateFilter({ verifiedOnly: e.target.checked })}
                className="rounded border-slate-400 text-emerald-500 focus:ring-emerald-500"
              />
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              Blockchain Verified Only
            </label>

            <div className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{pagination.total} results</span>
            </div>
          </div>

          <button
            onClick={() =>
              updateFilter({
                type: "",
                category: "all",
                status: "all",
                search: "",
                location: "",
                verifiedOnly: false,
              })
            }
            className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <PageLoader label="Loading items..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title="No matching items found"
          description="Try broadening your search keywords or removing some filters."
          action={
            <Link to="/report" className="btn-primary text-xs">
              Report an Item
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                disabled={pagination.page <= 1}
                onClick={() => updateFilter({ page: pagination.page - 1 })}
                className="btn-secondary py-2 px-4 text-xs"
              >
                Previous
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400 px-3">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                disabled={pagination.page >= pagination.pages}
                onClick={() => updateFilter({ page: pagination.page + 1 })}
                className="btn-secondary py-2 px-4 text-xs"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
