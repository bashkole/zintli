import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { shoppingListsApi, ingredientsApi, type ShoppingListDetail, type ShoppingListItemItem, type IngredientListItem } from "../api/client";

export default function ShoppingListDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [list, setList] = useState<ShoppingListDetail | null>(null);
  const [products, setProducts] = useState<IngredientListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addProductId, setAddProductId] = useState("");
  const [addQuantity, setAddQuantity] = useState("1");
  const [addUnit, setAddUnit] = useState("");
  const [adding, setAdding] = useState(false);

  const loadList = () => {
    if (!id) return;
    shoppingListsApi.get(id).then(setList).catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  };

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([shoppingListsApi.get(id), ingredientsApi.list({ limit: 500 })])
      .then(([listData, ingredientsData]) => {
        if (cancelled) return;
        setList(listData);
        setProducts(ingredientsData.products);
        if (ingredientsData.products.length > 0 && !addUnit) {
          setAddUnit(ingredientsData.products[0].unit);
          setAddProductId(ingredientsData.products[0].id);
        }
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    const p = products.find((x) => x.id === addProductId);
    if (p) setAddUnit(p.unit);
  }, [addProductId, products]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !addProductId) return;
    const q = parseFloat(addQuantity);
    if (Number.isNaN(q) || q <= 0) {
      setError("Enter a valid quantity");
      return;
    }
    setAdding(true);
    setError(null);
    shoppingListsApi
      .addItem(id, { productId: addProductId, quantity: q, unit: addUnit, notes: null })
      .then(() => {
        loadList();
        setAddQuantity("1");
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to add item"))
      .finally(() => setAdding(false));
  };

  const handleCheck = async (item: ShoppingListItemItem) => {
    if (!id) return;
    setError(null);
    shoppingListsApi
      .checkItem(id, item.id, !item.checked)
      .then(() => loadList())
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to update"));
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!id || !confirm("Remove this item from the list?")) return;
    setError(null);
    shoppingListsApi
      .deleteItem(id, itemId)
      .then(() => loadList())
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to remove"));
  };

  const handleDeleteList = async () => {
    if (!id || !confirm("Delete this shopping list? This cannot be undone.")) return;
    setError(null);
    shoppingListsApi
      .delete(id)
      .then(() => (window.location.href = "/shopping"))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to delete"));
  };

  if (loading || !list) {
    return <div style={{ padding: 24 }}>{loading ? "Loading..." : "List not found."}</div>;
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Link to="/shopping" style={{ color: "#1a1a2e" }}>Back to shopping lists</Link>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
        <h1 style={{ margin: 0, fontSize: 24 }}>{list.name}</h1>
        <button type="button" onClick={handleDeleteList} style={{ padding: "8px 16px", background: "#c00", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>
          Delete list
        </button>
      </div>
      {error && (
        <div style={{ padding: 12, marginBottom: 16, background: "#fee", color: "#c00", borderRadius: 4 }}>
          {error}
        </div>
      )}

      <form onSubmit={handleAddItem} style={{ marginBottom: 24, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
        <div>
          <label style={{ display: "block", marginBottom: 4, fontSize: 12, color: "#666" }}>Ingredient</label>
          <select
            value={addProductId}
            onChange={(e) => setAddProductId(e.target.value)}
            required
            style={{ padding: "8px 12px", minWidth: 180, border: "1px solid #ccc", borderRadius: 4 }}
          >
            <option value="">Select...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label style={{ display: "block", marginBottom: 4, fontSize: 12, color: "#666" }}>Quantity</label>
          <input
            type="number"
            min="0.0001"
            step="any"
            value={addQuantity}
            onChange={(e) => setAddQuantity(e.target.value)}
            required
            style={{ padding: "8px 12px", width: 80, border: "1px solid #ccc", borderRadius: 4 }}
          />
        </div>
        <div>
          <label style={{ display: "block", marginBottom: 4, fontSize: 12, color: "#666" }}>Unit</label>
          <input
            value={addUnit}
            onChange={(e) => setAddUnit(e.target.value)}
            required
            style={{ padding: "8px 12px", width: 70, border: "1px solid #ccc", borderRadius: 4 }}
          />
        </div>
        <button type="submit" disabled={adding} style={{ padding: "8px 16px", background: "#1a1a2e", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>
          {adding ? "Adding..." : "Add"}
        </button>
      </form>

      {list.items.length === 0 ? (
        <p style={{ color: "#666" }}>No items yet. Add ingredients above.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {list.items.map((item) => (
            <li
              key={item.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 0",
                borderBottom: "1px solid #eee",
              }}
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => handleCheck(item)}
                style={{ width: 18, height: 18, cursor: "pointer" }}
              />
              <span style={{ flex: 1, textDecoration: item.checked ? "line-through" : undefined, color: item.checked ? "#888" : undefined }}>
                {item.productName ?? item.productId} — {item.quantity} {item.unit}
                {item.notes ? ` (${item.notes})` : ""}
              </span>
              <button
                type="button"
                onClick={() => handleDeleteItem(item.id)}
                style={{ padding: "4px 10px", background: "transparent", color: "#c00", border: "1px solid #c00", borderRadius: 4, cursor: "pointer", fontSize: 12 }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
