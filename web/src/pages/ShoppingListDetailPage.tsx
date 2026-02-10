import { useState, useEffect } from "react"
import { useParams, Link } from "react-router-dom"
import { shoppingListsApi, ingredientsApi, type ShoppingListDetail, type ShoppingListItemItem, type IngredientListItem } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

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
    return (
      <div className="p-6">
        <Link to="/shopping" className="text-primary hover:underline">Back to shopping lists</Link>
        <p className="mt-4 text-muted-foreground">{loading ? "Loading..." : "List not found."}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/shopping" className="text-primary hover:underline">Back to shopping lists</Link>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{list.name}</h1>
        <Button type="button" variant="destructive" size="sm" onClick={handleDeleteList}>
          Delete list
        </Button>
      </div>
      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Add item</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddItem} className="flex flex-wrap items-end gap-4">
            <div>
              <Label className="text-xs text-muted-foreground">Ingredient</Label>
              <select
                value={addProductId}
                onChange={(e) => setAddProductId(e.target.value)}
                required
                className="mt-1 h-9 min-w-[180px] rounded-md border border-input bg-transparent px-3 py-1 text-sm"
              >
                <option value="">Select...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Quantity</Label>
              <Input
                type="number"
                min={0.0001}
                step="any"
                value={addQuantity}
                onChange={(e) => setAddQuantity(e.target.value)}
                required
                className="mt-1 w-24"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Unit</Label>
              <Input value={addUnit} onChange={(e) => setAddUnit(e.target.value)} required className="mt-1 w-20" />
            </div>
            <Button type="submit" disabled={adding}>
              {adding ? "Adding..." : "Add"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Items</CardTitle>
        </CardHeader>
        <CardContent>
          {list.items.length === 0 ? (
            <p className="text-muted-foreground">No items yet. Add ingredients above.</p>
          ) : (
            <ul className="list-none p-0 m-0 space-y-2">
              {list.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => handleCheck(item)}
                    className="rounded border-input h-4 w-4 cursor-pointer"
                  />
                  <span className={`flex-1 ${item.checked ? "line-through text-muted-foreground" : ""}`}>
                    {item.productName ?? item.productId} — {item.quantity} {item.unit}
                    {item.notes ? ` (${item.notes})` : ""}
                  </span>
                  <Button type="button" variant="outline" size="sm" className="text-destructive border-destructive/50" onClick={() => handleDeleteItem(item.id)}>
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
