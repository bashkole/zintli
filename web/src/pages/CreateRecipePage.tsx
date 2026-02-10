import { useState, useEffect } from "react"
import { useNavigate, Link } from "react-router-dom"
import { recipesApi, ingredientsApi, usersApi } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Trash2 } from "lucide-react"

type IngredientRow = { productId: string; quantity: string; unit: string; notes: string }

export default function CreateRecipePage() {
  const navigate = useNavigate()
  const [products, setProducts] = useState<Array<{ id: string; name: string; unit: string }>>([])
  const [locations, setLocations] = useState<Array<{ id: string; name: string }>>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [locationId, setLocationId] = useState("")
  const [ingredients, setIngredients] = useState<IngredientRow[]>([{ productId: "", quantity: "1", unit: "", notes: "" }])
  const [instructions, setInstructions] = useState<string[]>([""])
  const [servings, setServings] = useState(1)
  const [prepTime, setPrepTime] = useState("")
  const [cookTime, setCookTime] = useState("")
  const [difficulty, setDifficulty] = useState("")

  useEffect(() => {
    Promise.all([ingredientsApi.list({ limit: 500 }), usersApi.locations()])
      .then(([ingData, locData]) => {
        setProducts(ingData.products.map((p) => ({ id: p.id, name: p.name, unit: p.unit })))
        setLocations(locData.map((l) => ({ id: l.id, name: l.name })))
        if (ingData.products.length > 0 && !ingredients[0].unit) {
          setIngredients((prev) => {
            const next = [...prev]
            next[0] = { ...next[0], productId: ingData.products[0].id, unit: ingData.products[0].unit }
            return next
          })
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false))
  }, [])


  const addIngredient = () => {
    setIngredients((prev) => [...prev, { productId: products[0]?.id ?? "", quantity: "1", unit: products[0]?.unit ?? "", notes: "" }])
  }
  const removeIngredient = (idx: number) => {
    if (ingredients.length <= 1) return
    setIngredients((prev) => prev.filter((_, i) => i !== idx))
  }
  const updateIngredient = (idx: number, field: keyof IngredientRow, value: string) => {
    setIngredients((prev) => {
      const next = [...prev]
      next[idx] = { ...next[idx], [field]: field === "unit" ? value.toLowerCase() : value }
      if (field === "productId") {
        const p = products.find((x) => x.id === value)
        if (p) next[idx].unit = (p.unit || "").toLowerCase()
      }
      return next
    })
  }

  const addInstruction = () => setInstructions((prev) => [...prev, ""])
  const removeInstruction = (idx: number) => {
    if (instructions.length <= 1) return
    setInstructions((prev) => prev.filter((_, i) => i !== idx))
  }
  const updateInstruction = (idx: number, value: string) => {
    setInstructions((prev) => {
      const next = [...prev]
      next[idx] = value
      return next
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError("Name is required")
      return
    }
    const ingList = ingredients.filter((i) => i.productId && i.quantity && i.unit)
    if (ingList.length === 0) {
      setError("Add at least one ingredient")
      return
    }
    const instList = instructions.map((s) => s.trim()).filter(Boolean)
    if (instList.length === 0) {
      setError("Add at least one instruction")
      return
    }
    setSaving(true)
    setError(null)
    recipesApi
      .create({
        name: trimmedName,
        description: description.trim() || null,
        locationId: locationId || null,
        ingredients: ingList.map((i) => ({
          productId: i.productId,
          quantity: Number(parseFloat(i.quantity)) || 0,
          unit: (i.unit || "").trim().toLowerCase(),
          notes: i.notes.trim() || null,
        })),
        instructions: instList,
        servings: Number(servings) || 1,
        prepTime: prepTime ? parseInt(prepTime, 10) : null,
        cookTime: cookTime ? parseInt(cookTime, 10) : null,
        difficulty: difficulty || null,
      })
      .then((r) => navigate(`/recipes/${r.id}`))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to create recipe"))
      .finally(() => setSaving(false))
  }

  if (loading) return <div className="p-6">Loading...</div>

  return (
    <div className="space-y-6">
      <div>
        <Link to="/recipes" className="text-primary hover:underline">Back to recipes</Link>
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">New recipe</h1>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Basic info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required className="mt-1" />
            </div>
            <div>
              <Label>Description</Label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="mt-1 flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
              />
            </div>
            <div>
              <Label>Location</Label>
              <select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
              >
                <option value="">None</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-4">
              <div>
                <Label>Servings</Label>
                <Input type="number" min={1} value={servings} onChange={(e) => setServings(parseInt(e.target.value, 10) || 1)} className="mt-1 w-24" />
              </div>
              <div>
                <Label>Prep (min)</Label>
                <Input type="number" min={0} value={prepTime} onChange={(e) => setPrepTime(e.target.value)} className="mt-1 w-24" placeholder="Optional" />
              </div>
              <div>
                <Label>Cook (min)</Label>
                <Input type="number" min={0} value={cookTime} onChange={(e) => setCookTime(e.target.value)} className="mt-1 w-24" placeholder="Optional" />
              </div>
              <div>
                <Label>Difficulty</Label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="mt-1 h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                >
                  <option value="">—</option>
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Ingredients</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addIngredient}>
              <Plus className="h-4 w-4" /> Add
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {ingredients.map((ing, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-2">
                <select
                  value={ing.productId}
                  onChange={(e) => updateIngredient(idx, "productId", e.target.value)}
                  required
                  className="h-9 min-w-[180px] rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                >
                  <option value="">Select ingredient</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={ing.quantity}
                  onChange={(e) => updateIngredient(idx, "quantity", e.target.value)}
                  required
                  className="w-24"
                />
                <Input
                  value={ing.unit}
                  onChange={(e) => updateIngredient(idx, "unit", e.target.value.toLowerCase())}
                  required
                  className="w-20"
                  placeholder="Unit (e.g. g, ml)"
                />
                <Input
                  value={ing.notes}
                  onChange={(e) => updateIngredient(idx, "notes", e.target.value)}
                  className="flex-1 min-w-[100px]"
                  placeholder="Notes (optional)"
                />
                <Button type="button" variant="ghost" size="icon" onClick={() => removeIngredient(idx)} disabled={ingredients.length <= 1}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Instructions</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addInstruction}>
              <Plus className="h-4 w-4" /> Add step
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {instructions.map((step, idx) => (
              <div key={idx} className="flex gap-2">
                <span className="text-muted-foreground w-6 pt-2">{idx + 1}.</span>
                <textarea
                  value={step}
                  onChange={(e) => updateInstruction(idx, e.target.value)}
                  rows={2}
                  className="flex-1 rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                  placeholder="Step"
                />
                <Button type="button" variant="ghost" size="icon" onClick={() => removeInstruction(idx)} disabled={instructions.length <= 1}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Button type="submit" disabled={saving}>{saving ? "Creating..." : "Create recipe"}</Button>
      </form>
    </div>
  )
}
