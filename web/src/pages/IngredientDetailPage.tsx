import { useState, useEffect } from "react"
import { useParams, Link } from "react-router-dom"
import { ingredientsApi, suppliersApi, type IngredientDetail, type UnitOption } from "@/api/client"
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

export default function IngredientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const [item, setItem] = useState<IngredientDetail | null>(null)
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
  const [isActive, setIsActive] = useState(true)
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
    if (!id) return
    let cancelled = false
    setLoading(true)
    Promise.all([
      ingredientsApi.get(id),
      ingredientsApi.units(),
      suppliersApi.list({ limit: 100 }),
    ])
      .then(([p, u, s]) => {
        if (cancelled) return
        setItem(p)
        setUnits(u)
        setSuppliers(s.suppliers.map((x) => ({ id: x.id, name: x.name })))
        setName(p.name)
        setDescription(p.description ?? "")
        setCategory(p.category || "Uncategorized")
        setSku(p.sku ?? "")
        setUnit(p.unit || "")
        setIsActive(p.isActive ?? true)
        setBarcode(p.barcode ?? "")
        setTaxType(p.tax_type ?? "high")

        const ue = p.unit_equivalency
        if (ue?.base_quantity != null) setConvBaseQty(String(ue.base_quantity))
        if (ue?.equivalent_quantity != null) setConvEqQty(String(ue.equivalent_quantity))
        if (ue?.equivalent_unit) setConvEqUnit(ue.equivalent_unit)

        setPreferredSupplierId(p.preferred_supplier_id ?? "")
        setPreferredUnit(p.preferred_unit ?? "")
        if (p.pack_size != null) setPackSize(String(p.pack_size))
        if (p.pack_unit != null) setPackUnit(p.pack_unit)
        if (p.cost_per_pack != null) setCostPerPack(String(p.cost_per_pack))

        const ni = p.nutritional_info
        if (ni) {
          if (ni.calories != null) setCalories(String(ni.calories))
          if (ni.protein != null) setProtein(String(ni.protein))
          if (ni.carbs != null) setCarbs(String(ni.carbs))
          if (ni.fat != null) setFat(String(ni.fat))
          if (ni.fiber != null) setFiber(String(ni.fiber))
          if (ni.sodium != null) setSodium(String(ni.sodium))
        }

        if (p.package_variants?.length) {
          setVariants(
            p.package_variants.map((v) => ({
              barcode: v.barcode ?? "",
              size: v.size ?? "",
              price: v.price != null ? String(v.price) : "",
            }))
          )
        }
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [id])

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
    if (!id || !item) return
    if (!name.trim()) {
      setError("Name is required")
      return
    }
    if (!unit.trim()) {
      setError("Unit is required")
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
        : undefined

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
        : undefined

    const packSizeNum = packSize ? parseFloat(packSize) : undefined
    const costPerPackNum = costPerPack ? parseFloat(costPerPack) : undefined

    ingredientsApi
      .update(id, {
        name: name.trim(),
        description: description.trim() || undefined,
        category: category.trim() || "Uncategorized",
        sku: sku.trim() || undefined,
        unit: unit.trim().toLowerCase(),
        isActive: isActive,
        barcode: barcode.trim() || undefined,
        tax_type: taxType || undefined,
        unit_equivalency: unitEquivalency,
        nutritional_info: nutritionalInfo,
        pack_size: packSizeNum,
        cost_per_pack: costPerPackNum,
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
      })
      .then((updated) => setItem(updated))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to update"))
      .finally(() => setSaving(false))
  }

  const handleDelete = async () => {
    if (!id || !confirm("Delete this ingredient? This cannot be undone.")) return
    setError(null)
    ingredientsApi
      .delete(id)
      .then(() => (window.location.href = "/ingredients"))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to delete"))
  }

  if (loading || !item) {
    return (
      <div className="p-6">
        <Link to="/ingredients" className="text-primary hover:underline">Back to ingredients</Link>
        <p className="mt-4 text-muted-foreground">{loading ? "Loading..." : "Ingredient not found."}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <Link to="/ingredients" className="text-primary hover:underline">Back to ingredients</Link>
      </div>
      <div className="flex justify-between items-start">
        <h1 className="text-2xl font-semibold tracking-tight">Edit ingredient</h1>
        <Button type="button" variant="destructive" size="sm" onClick={handleDelete}>
          Delete
        </Button>
      </div>
      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Organization</CardTitle>
            <CardDescription>Ingredient belongs to this organization (read-only).</CardDescription>
          </CardHeader>
          <CardContent>
            <Input
              value={user?.organization?.name ?? item.organizationId ?? "—"}
              readOnly
              disabled
              className="bg-muted"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Basic info</CardTitle>
            <CardDescription>Name, category, unit and SKU.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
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
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-input"
              />
              <span className="text-sm font-medium">Active</span>
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Barcode</CardTitle>
            <CardDescription>Main barcode for this ingredient.</CardDescription>
          </CardHeader>
          <CardContent>
            <Label htmlFor="barcode">Barcode</Label>
            <Input
              id="barcode"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              className="mt-1"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Unit conversion</CardTitle>
            <CardDescription>e.g. 1 cup = 25 g (base unit = preferred unit).</CardDescription>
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
              placeholder="Equivalent unit"
              className="w-24"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Preferred supplier & pack</CardTitle>
            <CardDescription>Default supplier, preferred display unit, pack size and price.</CardDescription>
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
                <Label>Cost per pack (price)</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={costPerPack}
                  onChange={(e) => setCostPerPack(e.target.value)}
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
            <CardDescription>Variant barcode, size and price per variant.</CardDescription>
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
                  placeholder="Variant size (e.g. 330ml)"
                  value={variantSize}
                  onChange={(e) => setVariantSize(e.target.value)}
                  className="w-28"
                />
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Variant price"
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
            <CardTitle>Nutritional values</CardTitle>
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
            <CardDescription>Applicable VAT rate.</CardDescription>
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
            {saving ? "Saving..." : "Save"}
          </Button>
          <Link to="/ingredients">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
        </div>
      </form>
    </div>
  )
}
