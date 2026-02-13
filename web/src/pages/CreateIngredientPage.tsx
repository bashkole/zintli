import { useState, useEffect } from "react"
import { useNavigate, Link } from "react-router-dom"
import { ingredientsApi, suppliersApi, type UnitOption } from "@/api/client"
import { useAuth } from "@/contexts/AuthContext"
import { INGREDIENT_CATEGORIES } from "@/constants/ingredientCategories"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const COMMON_UNITS = ["unit", "g", "kg", "ml", "l", "oz", "lb", "cup", "tbsp", "tsp"]
const TAX_OPTIONS = [
  { value: "high", label: "VAT High (21%)" },
  { value: "low", label: "VAT Low (9%)" },
  { value: "none", label: "No VAT (0%)" },
] as const

type VariantRow = { barcode: string; size: string; price: string }

export default function CreateIngredientPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [units, setUnits] = useState<UnitOption[]>([])
  const [suppliers, setSuppliers] = useState<Array<{ id: string; name: string }>>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState("Uncategorized")
  const [sku, setSku] = useState("")
  const [unit, setUnit] = useState("")
  const [barcode, setBarcode] = useState("")
  const [taxType, setTaxType] = useState<string>("high")

  const [convBaseQty, setConvBaseQty] = useState("1")
  const [convEqQty, setConvEqQty] = useState("")
  const [convEqUnit, setConvEqUnit] = useState("")

  const [preferredSupplierId, setPreferredSupplierId] = useState("")
  const [preferredUnit, setPreferredUnit] = useState("")
  const [packSize, setPackSize] = useState("")
  const [packUnit, setPackUnit] = useState("")
  const [costPerPack, setCostPerPack] = useState("")

  const [calories, setCalories] = useState("")
  const [protein, setProtein] = useState("")
  const [carbs, setCarbs] = useState("")
  const [fat, setFat] = useState("")
  const [fiber, setFiber] = useState("")
  const [sodium, setSodium] = useState("")

  const [variants, setVariants] = useState<VariantRow[]>([])
  const [showVariantForm, setShowVariantForm] = useState(false)
  const [variantBarcode, setVariantBarcode] = useState("")
  const [variantSize, setVariantSize] = useState("")
  const [variantPrice, setVariantPrice] = useState("")

  useEffect(() => {
    Promise.all([ingredientsApi.units(), suppliersApi.list({ limit: 100 })])
      .then(([u, s]) => {
        setUnits(u)
        setSuppliers(s.suppliers.map((x) => ({ id: x.id, name: x.name })))
        if (u.length && !unit) setUnit(u[0].name?.toLowerCase() ?? "unit")
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false))
  }, [])

  const addVariant = () => {
    if (!variantBarcode.trim() || !variantSize.trim() || !variantPrice.trim()) return
    setVariants((v) => [...v, { barcode: variantBarcode.trim(), size: variantSize.trim(), price: variantPrice.trim() }])
    setVariantBarcode("")
    setVariantSize("")
    setVariantPrice("")
    setShowVariantForm(false)
  }

  const removeVariant = (index: number) => {
    setVariants((v) => v.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError("Name is required")
      return
    }
    if (!unit.trim()) {
      setError("Unit is required")
      return
    }
    if (!user?.organization?.id) {
      setError("Organization is required. Please ensure you're logged in with an organization.")
      return
    }
    setSaving(true)
    setError(null)

    const unitEquivalency =
      convEqQty.trim() && convEqUnit.trim()
        ? {
            base_quantity: parseFloat(convBaseQty) || 1,
            base_unit: (unit || "").toLowerCase(),
            equivalent_quantity: parseFloat(convEqQty),
            equivalent_unit: convEqUnit.trim().toLowerCase(),
          }
        : null

    const nutritionalInfo =
      calories || protein || carbs || fat || fiber || sodium
        ? {
            calories: calories ? parseFloat(calories) : undefined,
            protein: protein ? parseFloat(protein) : undefined,
            carbs: carbs ? parseFloat(carbs) : undefined,
            fat: fat ? parseFloat(fat) : undefined,
            fiber: fiber ? parseFloat(fiber) : undefined,
            sodium: sodium ? parseFloat(sodium) : undefined,
          }
        : null

    const packSizeNum = packSize ? parseFloat(packSize) : null
    const costPerPackNum = costPerPack ? parseFloat(costPerPack) : null

    ingredientsApi
      .create({
        name: name.trim(),
        description: description.trim() || undefined,
        category: category.trim() || "Uncategorized",
        sku: sku.trim() || undefined,
        unit: unit.trim().toLowerCase(),
        barcode: barcode.trim() || undefined,
        tax_type: taxType || null,
        unit_equivalency: unitEquivalency ?? undefined,
        nutritional_info: nutritionalInfo ?? undefined,
        pack_size: packSizeNum ?? undefined,
        cost_per_pack: costPerPackNum ?? undefined,
        pack_unit: packUnit.trim() || undefined,
        preferred_unit: preferredUnit.trim() || undefined,
        preferred_supplier_id: preferredSupplierId || undefined,
        package_variants:
          variants.length > 0
            ? variants.map((v) => ({
                barcode: v.barcode,
                size: v.size,
                price: parseFloat(v.price) || 0,
              }))
            : undefined,
        organization_id: user.organization.id,
      })
      .then(() => navigate("/ingredients"))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to create ingredient"))
      .finally(() => setSaving(false))
  }

  if (loading) {
    return (
      <div className="p-6">
        <Link to="/ingredients" className="text-primary hover:underline">Back to ingredients</Link>
        <p className="mt-4 text-muted-foreground">Loading...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <Link to="/ingredients" className="text-primary hover:underline">Back to ingredients</Link>
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">Create ingredient</h1>
      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Basic info</CardTitle>
            <CardDescription>Name, category, unit and SKU (stock-keeping unit).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Fresh Basil"
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="mt-1 flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                placeholder="Optional"
              />
            </div>
            <div>
              <Label>Category</Label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
              >
                {INGREDIENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="sku">SKU</Label>
              <Input
                id="sku"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Stock-keeping unit (optional, must be unique)"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="unit">Unit *</Label>
              <select
                id="unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                required
                className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
              >
                <option value="">Select unit</option>
                {units.length
                  ? units.map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name}
                      </option>
                    ))
                  : COMMON_UNITS.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
              </select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Barcode</CardTitle>
            <CardDescription>Main barcode for this ingredient (optional).</CardDescription>
          </CardHeader>
          <CardContent>
            <Label htmlFor="barcode">Barcode</Label>
            <Input
              id="barcode"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="e.g. 5449000000996"
              className="mt-1"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Unit conversion (optional)</CardTitle>
            <CardDescription>e.g. 1 cup = 25 g or 1 egg = 50 g</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Input
              type="number"
              min={0}
              step="any"
              value={convBaseQty}
              onChange={(e) => setConvBaseQty(e.target.value)}
              className="w-20"
            />
            <span className="text-sm font-medium">{unit || "unit"}</span>
            <span>=</span>
            <Input
              type="number"
              min={0}
              step="any"
              value={convEqQty}
              onChange={(e) => setConvEqQty(e.target.value)}
              placeholder="Qty"
              className="w-24"
            />
            <Input
              value={convEqUnit}
              onChange={(e) => setConvEqUnit(e.target.value.toLowerCase())}
              placeholder="Unit"
              className="w-24"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Preferred supplier & pack</CardTitle>
            <CardDescription>Default supplier, preferred display unit, and pack size/cost (optional).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Preferred display unit</Label>
              <select
                value={preferredUnit}
                onChange={(e) => setPreferredUnit(e.target.value.toLowerCase())}
                className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
              >
                <option value="">Same as base unit</option>
                {units.length
                  ? units.map((u) => (
                      <option key={u.id} value={u.name?.toLowerCase() ?? ""}>
                        {u.name}
                      </option>
                    ))
                  : COMMON_UNITS.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
              </select>
              <p className="text-xs text-muted-foreground mt-1">Optional: preferred unit for display (e.g. cups instead of g).</p>
            </div>
            <div>
              <Label>Preferred supplier</Label>
              <select
                value={preferredSupplierId}
                onChange={(e) => setPreferredSupplierId(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
              >
                <option value="">None</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Pack size</Label>
                <Input
                  type="number"
                  min={0}
                  step="any"
                  value={packSize}
                  onChange={(e) => setPackSize(e.target.value)}
                  placeholder="e.g. 12"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Pack unit</Label>
                <Input
                  value={packUnit}
                  onChange={(e) => setPackUnit(e.target.value.toLowerCase())}
                  placeholder={unit || "unit"}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Cost per pack</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={costPerPack}
                  onChange={(e) => setCostPerPack(e.target.value)}
                  placeholder="0.00"
                  className="mt-1"
                />
              </div>
            </div>
            {packSize && costPerPack && parseFloat(packSize) > 0 && (
              <p className="text-sm text-muted-foreground">
                Unit cost: {(parseFloat(costPerPack) / parseFloat(packSize)).toFixed(4)} per {packUnit || "unit"}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Barcode variants</CardTitle>
            <CardDescription>Different sizes/formats with their own barcode and price (optional).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {variants.map((v, i) => (
              <div key={i} className="flex items-center gap-2 rounded border p-2 text-sm">
                <span className="font-mono">{v.barcode}</span>
                <span className="text-muted-foreground">{v.size}</span>
                <span>{v.price}</span>
                <Button type="button" variant="ghost" size="sm" onClick={() => removeVariant(i)}>
                  Remove
                </Button>
              </div>
            ))}
            {showVariantForm ? (
              <div className="flex flex-wrap items-end gap-2 rounded border border-dashed p-3">
                <Input
                  placeholder="Barcode"
                  value={variantBarcode}
                  onChange={(e) => setVariantBarcode(e.target.value)}
                  className="w-36"
                />
                <Input
                  placeholder="Size (e.g. 330ml)"
                  value={variantSize}
                  onChange={(e) => setVariantSize(e.target.value)}
                  className="w-28"
                />
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Price"
                  value={variantPrice}
                  onChange={(e) => setVariantPrice(e.target.value)}
                  className="w-24"
                />
                <Button type="button" size="sm" onClick={addVariant}>
                  Add
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setShowVariantForm(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button type="button" variant="outline" size="sm" onClick={() => setShowVariantForm(true)}>
                Add variant
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Nutritional values (optional)</CardTitle>
            <CardDescription>Per 100g or per serving.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <Label>Calories (kcal)</Label>
                <Input type="number" min={0} step="any" value={calories} onChange={(e) => setCalories(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Protein (g)</Label>
                <Input type="number" min={0} step="any" value={protein} onChange={(e) => setProtein(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Carbs (g)</Label>
                <Input type="number" min={0} step="any" value={carbs} onChange={(e) => setCarbs(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Fat (g)</Label>
                <Input type="number" min={0} step="any" value={fat} onChange={(e) => setFat(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Fiber (g)</Label>
                <Input type="number" min={0} step="any" value={fiber} onChange={(e) => setFiber(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Sodium (mg)</Label>
                <Input type="number" min={0} step="any" value={sodium} onChange={(e) => setSodium(e.target.value)} className="mt-1" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tax (VAT)</CardTitle>
            <CardDescription>Applicable VAT rate for this ingredient.</CardDescription>
          </CardHeader>
          <CardContent>
            <select
              value={taxType}
              onChange={(e) => setTaxType(e.target.value)}
              className="h-9 w-full max-w-xs rounded-md border border-input bg-transparent px-3 py-1 text-sm"
            >
              {TAX_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </CardContent>
        </Card>

        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? "Creating..." : "Create ingredient"}
          </Button>
          <Link to="/ingredients">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
        </div>
      </form>
    </div>
  )
}
