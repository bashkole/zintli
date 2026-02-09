import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ingredientsApi, type IngredientDetail, type UnitOption } from "../api/client";

export default function IngredientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<IngredientDetail | null>(null);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", category: "Uncategorized", sku: "", unit: "", isActive: true });

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([ingredientsApi.get(id), ingredientsApi.units()])
      .then(([p, u]) => {
        if (cancelled) return;
        setItem(p);
        setUnits(u);
        setForm({
          name: p.name,
          description: p.description ?? "",
          category: p.category,
          sku: p.sku ?? "",
          unit: p.unit,
          isActive: p.isActive,
        });
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !item) return;
    setSaving(true);
    setError(null);
    ingredientsApi
      .update(id, {
        name: form.name,
        description: form.description || undefined,
        category: form.category,
        sku: form.sku || undefined,
        unit: form.unit,
        isActive: form.isActive,
      })
      .then((updated) => {
        setItem(updated);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to update"))
      .finally(() => setSaving(false));
  };

  const handleDelete = async () => {
    if (!id || !confirm("Delete this ingredient? This cannot be undone.")) return;
    setError(null);
    ingredientsApi
      .delete(id)
      .then(() => (window.location.href = "/ingredients"))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to delete"));
  };

  if (loading || !item) {
    return <div style={{ padding: 24 }}>{loading ? "Loading..." : "Ingredient not found."}</div>;
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Link to="/ingredients" style={{ color: "#1a1a2e" }}>Back to ingredients</Link>
      </div>
      <h1 style={{ margin: "0 0 16px", fontSize: 24 }}>Edit ingredient</h1>
      {error && (
        <div style={{ padding: 12, marginBottom: 16, background: "#fee", color: "#c00", borderRadius: 4 }}>
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} style={{ maxWidth: 480 }}>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>Name</label>
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
            style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 4 }}
          />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>Description</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={2}
            style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 4 }}
          />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>Category</label>
          <input
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            required
            style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 4 }}
          />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>Unit</label>
          <select
            value={form.unit}
            onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
            required
            style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 4 }}
          >
            {units.map((u) => (
              <option key={u.id} value={u.name}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>SKU</label>
          <input
            value={form.sku}
            onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
            style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 4 }}
          />
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
          />
          Active
        </label>
        <div style={{ display: "flex", gap: 12 }}>
          <button type="submit" disabled={saving} style={{ padding: "10px 20px", background: "#1a1a2e", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>
            {saving ? "Saving..." : "Save"}
          </button>
          <button type="button" onClick={handleDelete} style={{ padding: "10px 20px", background: "#c00", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>
            Delete
          </button>
        </div>
      </form>
    </div>
  );
}
