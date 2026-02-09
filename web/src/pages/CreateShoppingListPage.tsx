import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { shoppingListsApi } from "../api/client";

export default function CreateShoppingListPage() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Name is required");
      return;
    }
    setSaving(true);
    setError(null);
    shoppingListsApi
      .create({ name: trimmed })
      .then((list) => navigate(`/shopping/${list.id}`))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to create list"))
      .finally(() => setSaving(false));
  };

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Link to="/shopping" style={{ color: "#1a1a2e" }}>Back to shopping lists</Link>
      </div>
      <h1 style={{ margin: "0 0 16px", fontSize: 24 }}>New shopping list</h1>
      {error && (
        <div style={{ padding: 12, marginBottom: 16, background: "#fee", color: "#c00", borderRadius: 4 }}>
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} style={{ maxWidth: 400 }}>
        <div style={{ marginBottom: 12 }}>
          <label style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>List name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g. Weekly groceries"
            style={{ width: "100%", padding: "8px 12px", border: "1px solid #ccc", borderRadius: 4 }}
          />
        </div>
        <button type="submit" disabled={saving} style={{ padding: "10px 20px", background: "#1a1a2e", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>
          {saving ? "Creating..." : "Create list"}
        </button>
      </form>
    </div>
  );
}
