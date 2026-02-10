import { useState, useEffect, useRef } from "react"
import { Link, useNavigate } from "react-router-dom"
import { recipesApi, usersApi, type RecipeListItem } from "@/api/client"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { FileDown, Upload } from "lucide-react"

const RECIPE_CSV_HEADERS = "name,description,servings,prep_time,cook_time,difficulty,instructions"
const RECIPE_CSV_EXAMPLE = "Simple Salad,Fresh garden salad,4,15,0,EASY,Wash lettuce|Chop vegetables|Add dressing|Toss and serve"

export default function RecipesListPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState<RecipeListItem[]>([])
  const [copyingId, setCopyingId] = useState<string | null>(null)
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, pages: 0 })
  const [search, setSearch] = useState("")
  const [locationId, setLocationId] = useState("")
  const [locations, setLocations] = useState<Array<{ id: string; name: string }>>([])
  const locationNames = Object.fromEntries(locations.map((l) => [l.id, l.name]))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [importResult, setImportResult] = useState<{ created: number; errors: Array<{ row: number; name: string; error: string }>; message: string } | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    usersApi.locations().then((list) => setLocations(list.map((l) => ({ id: l.id, name: l.name })))).catch(() => {})
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    recipesApi
      .list({
        search: search || undefined,
        locationId: locationId || undefined,
        page: pagination.page,
        limit: pagination.limit,
      })
      .then((data) => {
        if (!cancelled) {
          setItems(data.recipes)
          setPagination((p) => ({ ...p, ...data.pagination }))
        }
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [search, locationId, pagination.page, pagination.limit])

  const handleDownloadTemplate = () => {
    const csv = [RECIPE_CSV_HEADERS, RECIPE_CSV_EXAMPLE].join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "recipes-template.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleCopy = async (recipeId: string) => {
    setCopyingId(recipeId)
    setError(null)
    try {
      const copy = await recipesApi.copy(recipeId)
      navigate(`/recipes/${copy.id}/edit`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to copy recipe")
    } finally {
      setCopyingId(null)
    }
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setImportError("Please select a CSV file")
      return
    }
    setImportError(null)
    setImportResult(null)
    setImporting(true)
    try {
      const result = await recipesApi.importCsv(file)
      setImportResult(result)
      if (result.created > 0) {
        setPagination((p) => ({ ...p, page: 1 }))
        recipesApi.list({ page: 1, limit: pagination.limit }).then((data) => {
          setItems(data.recipes)
          setPagination((p) => ({ ...p, ...data.pagination }))
        }).catch(() => {})
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Import failed")
    } finally {
      setImporting(false)
      e.target.value = ""
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Recipes</h1>

      <Card>
        <CardHeader>
          <CardTitle>Bulk import</CardTitle>
          <CardDescription>
            Download the template (columns: name, description, servings, prep_time, cook_time, difficulty, instructions). Use | to separate instruction steps.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-4">
          <Button onClick={handleDownloadTemplate} variant="outline" size="sm">
            <FileDown className="h-4 w-4" />
            Download template
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleImport}
            disabled={importing}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            {importing ? "Importing..." : "Upload CSV"}
          </Button>
        </CardContent>
        {(importError || importResult) && (
          <CardContent className="pt-0">
            {importError && <p className="text-sm text-destructive">{importError}</p>}
            {importResult && !importError && (
              <p className="text-sm text-muted-foreground">
                {importResult.message}
                {importResult.errors?.length ? (
                  <span className="block mt-1">
                    Errors: {importResult.errors.slice(0, 5).map((e) => `Row ${e.row} (${e.name}): ${e.error}`).join("; ")}
                    {importResult.errors.length > 5 && ` and ${importResult.errors.length - 5} more`}
                  </span>
                ) : null}
              </p>
            )}
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>All recipes</CardTitle>
          <Link to="/recipes/new">
            <Button size="sm">New recipe</Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-center mb-4">
            <Input
              type="search"
              placeholder="Search by name or description"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm"
            >
              <option value="">All sites</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>
          {error && <p className="text-sm text-destructive mb-4">{error}</p>}
          {loading ? (
            <p className="text-muted-foreground">Loading...</p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Organization</TableHead>
                    <TableHead>Site</TableHead>
                    <TableHead>Servings</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead className="w-[140px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell className="text-muted-foreground">{user?.organization?.name ?? r.organizationId ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{r.locationId ? (locationNames[r.locationId] ?? r.locationId) : "—"}</TableCell>
                      <TableCell>{r.servings}</TableCell>
                      <TableCell>{r.version}</TableCell>
                      <TableCell className="flex gap-2">
                        <Link to={`/recipes/${r.id}`}>
                          <Button variant="ghost" size="sm">View</Button>
                        </Link>
                        <Link to={`/recipes/${r.id}/edit`}>
                          <Button variant="ghost" size="sm">Edit</Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopy(r.id)}
                          disabled={copyingId === r.id}
                        >
                          {copyingId === r.id ? "Copying..." : "Copy"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {pagination.pages > 1 && (
                <div className="flex items-center gap-4 mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {pagination.page} of {pagination.pages} ({pagination.total} total)
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
