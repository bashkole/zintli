import { useState, useEffect } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import { recipesApi, ingredientsApi, usersApi, type RecipeDetail } from "@/api/client"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [recipe, setRecipe] = useState<RecipeDetail | null>(null)
  const [copying, setCopying] = useState(false)
  const [productNames, setProductNames] = useState<Record<string, string>>({})
  const [locationName, setLocationName] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    recipesApi
      .get(id)
      .then((r) => {
        if (cancelled) return
        setRecipe(r)
        if (r.locationId) {
          usersApi.locations().then((locs) => {
            const loc = locs.find((l) => l.id === r.locationId)
            if (!cancelled && loc) setLocationName(loc.name)
          }).catch(() => {})
        }
        const ids = [...new Set(r.ingredients.map((i) => i.productId))]
        if (ids.length === 0) return
        ingredientsApi.list({ limit: 500 }).then((data) => {
          const map: Record<string, string> = {}
          data.products.forEach((p) => {
            map[p.id] = p.name
          })
          if (!cancelled) setProductNames(map)
        })
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [id])

  const handleCopy = async () => {
    if (!id) return
    setCopying(true)
    setError(null)
    recipesApi
      .copy(id)
      .then((copy) => navigate(`/recipes/${copy.id}/edit`))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to copy recipe"))
      .finally(() => setCopying(false))
  }

  const handleDelete = async () => {
    if (!id || !confirm("Delete this recipe? This cannot be undone.")) return
    setError(null)
    recipesApi
      .delete(id)
      .then(() => (window.location.href = "/recipes"))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to delete"))
  }

  if (loading || !recipe) {
    return <div className="p-6">{loading ? "Loading..." : "Recipe not found."}</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/recipes" className="text-primary hover:underline">Back to recipes</Link>
      </div>
      <div className="flex justify-between items-start">
        <h1 className="text-2xl font-semibold tracking-tight">{recipe.name}</h1>
        <div className="flex gap-2">
          <Link to={`/recipes/${recipe.id}/edit`}>
            <Button variant="outline" size="sm">Edit</Button>
          </Link>
          <Button variant="outline" size="sm" onClick={handleCopy} disabled={copying}>
            {copying ? "Copying..." : "Copy recipe"}
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete}>Delete</Button>
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        <span>Organization: {user?.organization?.name ?? recipe.organizationId ?? "—"}</span>
        <span>Site: {locationName ?? recipe.locationId ?? "—"}</span>
      </div>
      {recipe.description && (
        <p className="text-muted-foreground">{recipe.description}</p>
      )}
      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        <span>Servings: {recipe.servings}</span>
        {recipe.prepTime != null && <span>Prep: {recipe.prepTime} min</span>}
        {recipe.cookTime != null && <span>Cook: {recipe.cookTime} min</span>}
        {recipe.difficulty && <span>Difficulty: {recipe.difficulty}</span>}
        {recipe.tags?.length ? <span>Tags: {recipe.tags.join(", ")}</span> : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ingredients</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc pl-5 space-y-1">
            {recipe.ingredients.map((ing, idx) => (
              <li key={idx}>
                {productNames[ing.productId] ?? ing.productId} — {ing.quantity} {ing.unit}
                {ing.notes ? ` (${ing.notes})` : ""}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Instructions</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal pl-5 space-y-2">
            {recipe.instructions.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}
