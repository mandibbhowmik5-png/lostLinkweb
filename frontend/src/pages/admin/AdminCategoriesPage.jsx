import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { adminService } from "../../services/otherServices";
import { useToast } from "../../context/ToastContext";
import { PageLoader, Badge } from "../../components/ui/UIPrimitives";
import { getErrorMessage } from "../../utils/format";

export function AdminCategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: "", description: "" });
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const res = await adminService.getCategories();
      setCategories(res.categories || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await adminService.createCategory(form);
      toast.success(res.message);
      setForm({ name: "", description: "" });
      setCategories((prev) => [...prev, res.category]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (cat) => {
    try {
      const res = await adminService.updateCategory(cat._id, { isActive: !cat.isActive });
      setCategories((prev) => prev.map((c) => (c._id === cat._id ? res.category : c)));
      toast.success("Category updated.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await adminService.deleteCategory(cat._id);
      setCategories((prev) => prev.filter((c) => c._id !== cat._id));
      toast.success("Category deleted.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <PageLoader label="Loading categories..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Manage Categories
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Add, toggle, or remove item categories used across LostLink forms and filters.
        </p>
      </div>

      <form onSubmit={handleCreate} className="glass-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Category Name *
          </label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g., Musical Instruments"
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Description
          </label>
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Guitars, headphones, cases..."
            className="input-field"
          />
        </div>
        <button type="submit" disabled={creating} className="btn-primary h-[42px]">
          <Plus className="h-4 w-4" /> Add Category
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((cat) => (
          <div key={cat._id} className="glass-card p-4 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <p className="font-bold text-sm text-slate-900 dark:text-white">{cat.name}</p>
                <Badge status={cat.isActive ? "approved" : "cancelled"}>
                  {cat.isActive ? "Active" : "Hidden"}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {cat.description || cat.slug}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => toggleActive(cat)} className="btn-secondary py-1.5 px-3 text-[11px]">
                {cat.isActive ? "Hide" : "Show"}
              </button>
              <button
                onClick={() => handleDelete(cat)}
                className="btn-secondary py-1.5 px-2.5 text-[11px] text-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
