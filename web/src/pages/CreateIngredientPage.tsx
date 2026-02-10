import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ingredientsApi, type UnitOption } from "../api/client";

export default function CreateIngredientPage() {
  const navigate = useNavigate();
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", category: "Uncategorized", sku: "", unit: "" });

  useEffect(() => {
    ingredientsApi
      .units()
      .then(setUnits)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load units"))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.unit) {
      setError("Please select a unit");
      return;
    }
    setSaving(true);
    setError(null);
    ingredientsApi
      .create({
        name: form.name.trim(),
        description: form.description?.trim() || undefined,
        category: form.category.trim(),
        sku: form.sku?.trim() || undefined,
        unit: (form.unit || "").trim().toLowerCase(),
      })
      .then(() => navigate("/ingredients"))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to create ingredient"))
      .finally(() => setSaving(false));
  };

  if (loading) {
    return <div style={{ padding: 24 }}>Loading...</div>;
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Link to="/ingredients" style={{ color: "#1a1a2e" }}>Back to ingredients</Link>
      </div>
      <h1 style={{ margin: "0 0 16px", fontSize: 24 }}>Create ingredient</h1>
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
            <option value="">Select unit</option>
            {units.map((u) => (
              <option key={u.id} value={u.name}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>SKU</label>
          <input
            value={form.sku}
            onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
            style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 4 }}
          />
        </div>
        <button type="submit" disabled={saving} style={{ padding: "10px 20px", background: "#1a1a2e", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>
          {saving ? "Creating..." : "Create ingredient"}
        </button>
      </form>
    </div>
  );
}
