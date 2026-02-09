import { useState, useEffect } from "react"
import { useNavigate, Link } from "react-router-dom"
import { ordersApi, suppliersApi, usersApi, ingredientsApi } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Trash2 } from "lucide-react"

type LineRow = { productId: string; quantity: string; unitPrice: string; notes: string }

export default function CreateOrderPage() {
  const navigate = useNavigate()
  const [suppliers, setSuppliers] = useState<Array<{ id: string; name: string }>>([])
  const [locations, setLocations] = useState<Array<{ id: string; name: string }>>([])
  const [products, setProducts] = useState<Array<{ id: string; name: string; unit: string }>>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [supplierId, setSupplierId] = useState("")
  const [locationId, setLocationId] = useState("")
  const [notes, setNotes] = useState("")
  const [lines, setLines] = useState<LineRow[]>([{ productId: "", quantity: "1", unitPrice: "0", notes: "" }])

  useEffect(() => {
    Promise.all([suppliersApi.list({ limit: 100 }), usersApi.locations(), ingredientsApi.list({ limit: 500 })])
      .then(([s, l, p]) => {
        setSuppliers(s.suppliers.map((x) => ({ id: x.id, name: x.name })))
        setLocations(l.map((x) => ({ id: x.id, name: x.name })))
        setProducts(p.products.map((x) => ({ id: x.id, name: x.name, unit: x.unit })))
        if (s.suppliers[0]) setSupplierId(s.suppliers[0].id)
        if (l[0]) setLocationId(l[0].id)
        if (p.products[0]) setLines([{ productId: p.products[0].id, quantity: "1", unitPrice: "0", notes: "" }])
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false))
  }, [])

  const addLine = () => setLines((prev) => [...prev, { productId: products[0]?.id ?? "", quantity: "1", unitPrice: "0", notes: "" }])
  const removeLine = (i: number) => { if (lines.length <= 1) return; setLines((prev) => prev.filter((_, j) => j !== i)) }
  const updateLine = (i: number, field: keyof LineRow, value: string) => {
    setLines((prev) => { const n = [...prev]; n[i] = { ...n[i], [field]: value }; return n })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!supplierId || !locationId) { setError("Select supplier and location"); return }
    const validLines = lines.filter((l) => l.productId && l.quantity && parseFloat(l.unitPrice) >= 0)
    if (validLines.length === 0) { setError("Add at least one line"); return }
    setSaving(true)
    setError(null)
    ordersApi.create({
      supplierId,
      locationId,
      notes: notes.trim() || null,
      orderLines: validLines.map((l) => ({ productId: l.productId, quantity: parseInt(l.quantity, 10) || 0, unitPrice: parseFloat(l.unitPrice) || 0, notes: l.notes.trim() || null })),
    }).then((o) => navigate(`/orders/${o.id}`))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to create"))
      .finally(() => setSaving(false))
  }

  if (loading) return <div className="p-6">Loading...</div>

  return (
    <div className="space-y-6">
      <div><Link to="/orders" className="text-primary hover:underline">Back to orders</Link></div>
      <h1 className="text-2xl font-semibold tracking-tight">New order</h1>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <form onSubmit={handleSubmit}>
        <Card className="max-w-2xl">
          <CardHeader><CardTitle>Order</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div><Label>Supplier</Label><select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required className="mt-1 h-9 w-full rounded-md border border-input px-3"><option value="">Select</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
            <div><Label>Location</Label><select value={locationId} onChange={(e) => setLocationId(e.target.value)} required className="mt-1 h-9 w-full rounded-md border border-input px-3"><option value="">Select</option>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
            <div><Label>Notes</Label><textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 w-full rounded-md border border-input px-3 py-2 text-sm" rows={2} /></div>
            <div className="flex justify-between"><Label>Lines</Label><Button type="button" variant="outline" size="sm" onClick={addLine}><Plus className="h-4 w-4" /> Add</Button></div>
            {lines.map((line, i) => (
              <div key={i} className="flex flex-wrap gap-2 items-center">
                <select value={line.productId} onChange={(e) => updateLine(i, "productId", e.target.value)} required className="h-9 min-w-[180px] rounded-md border border-input px-3"><option value="">Product</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
                <Input type="number" min="1" value={line.quantity} onChange={(e) => updateLine(i, "quantity", e.target.value)} className="w-20" />
                <Input type="number" min="0" step="0.01" value={line.unitPrice} onChange={(e) => updateLine(i, "unitPrice", e.target.value)} className="w-24" placeholder="Unit price" />
                <Input value={line.notes} onChange={(e) => updateLine(i, "notes", e.target.value)} className="flex-1 min-w-[80px]" placeholder="Notes" />
                <Button type="button" variant="ghost" size="icon" onClick={() => removeLine(i)} disabled={lines.length <= 1}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            <Button type="submit" disabled={saving}>{saving ? "Creating..." : "Create order"}</Button>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
