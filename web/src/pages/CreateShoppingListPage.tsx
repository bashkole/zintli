import { useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import { shoppingListsApi } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function CreateShoppingListPage() {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError("Name is required")
      return
    }
    setSaving(true)
    setError(null)
    shoppingListsApi
      .create({ name: trimmed })
      .then((list) => navigate(`/shopping/${list.id}`))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to create list"))
      .finally(() => setSaving(false))
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <Link to="/shopping" className="text-primary hover:underline">Back to shopping lists</Link>
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">New shopping list</h1>
      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 text-sm">
          {error}
        </div>
      )}
      <Card>
        <CardHeader>
          <CardTitle>List name</CardTitle>
          <CardDescription>Create a new shopping list.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">List name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g. Weekly groceries"
                className="mt-1"
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Creating..." : "Create list"}
              </Button>
              <Link to="/shopping">
                <Button type="button" variant="outline">Cancel</Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
