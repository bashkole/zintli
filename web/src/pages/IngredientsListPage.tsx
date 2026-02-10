import { useState, useEffect, useRef } from "react"
import { Link } from "react-router-dom"
import { ingredientsApi, type IngredientListItem } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Download, Upload, FileDown } from "lucide-react"

export default function IngredientsListPage() {
  const [items, setItems] = useState<IngredientListItem[]>([])
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, pages: 0 })
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("")
  const [includeInactive, setIncludeInactive] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [catalogueError, setCatalogueError] = useState<string | null>(null)
  const [importResult, setImportResult] = useState<{ created: number; updated: number; errors: Array<{ row: number; name: string; error: string }>; message: string } | null>(null)
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    ingredientsApi
      .list({
        search: search || undefined,
        category: category || undefined,
        includeInactive,
        page: pagination.page,
        limit: pagination.limit,
      })
      .then((data) => {
        if (!cancelled) {
          setItems(data.products)
          setPagination((p) => ({ ...p, ...data.pagination }))
        }
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [search, category, includeInactive, pagination.page, pagination.limit])

  const handleExport = async () => {
    setCatalogueError(null)
    setExporting(true)
    try {
      const blob = await ingredientsApi.exportCatalogue(includeInactive)
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "ingredients-catalogue.csv"
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setCatalogueError(e instanceof Error ? e.message : "Export failed")
    } finally {
      setExporting(false)
    }
  }

  const INGREDIENT_CSV_HEADERS = [
    "name", "description", "category", "sku", "unit", "is_active",
    "organization_id",
    "barcode", "tax_type",
    "base_quantity", "base_unit", "equivalent_quantity", "equivalent_unit",
    "calories", "protein", "carbs", "fat", "fiber", "sodium",
    "pack_size", "pack_unit", "cost_per_pack", "preferred_supplier_id",
    "package_variants",
  ].join(",")
  const INGREDIENT_CSV_EXAMPLE =
    'Flour,"All-purpose flour",Dry stock,SKU-FLOUR,kg,true,,,high,1,kg,1000,g,364,10,76,1,2.7,2,12.5,kg,8.50,,"[{""barcode"":""1234567890123"",""size"":""1kg"",""price"":8.5}]"'

  const handleDownloadTemplate = () => {
    const csv = [INGREDIENT_CSV_HEADERS, INGREDIENT_CSV_EXAMPLE].join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "ingredients-template.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setCatalogueError("Please select a CSV file")
      return
    }
    setCatalogueError(null)
    setImportResult(null)
    setImporting(true)
    try {
      const result = await ingredientsApi.importCatalogue(file)
      setImportResult(result)
      if (result.created > 0 || result.updated > 0) {
        setPagination((p) => ({ ...p, page: 1 }))
        ingredientsApi
          .list({ page: 1, limit: pagination.limit, includeInactive })
          .then((data) => {
            setItems(data.products)
            setPagination((p) => ({ ...p, ...data.pagination }))
          })
          .catch(() => {})
      }
    } catch (err) {
      setCatalogueError(err instanceof Error ? err.message : "Import failed")
    } finally {
      setImporting(false)
      e.target.value = ""
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Ingredients</h1>

      <Card>
        <CardHeader>
          <CardTitle>Ingredient catalogue</CardTitle>
          <CardDescription>
            Export or import ingredients as CSV. Columns: name, description, category, sku, unit, is_active, organization_id, barcode, tax_type, base_quantity, base_unit, equivalent_quantity, equivalent_unit, calories, protein, carbs, fat, fiber, sodium, pack_size, pack_unit, cost_per_pack, preferred_supplier_id, package_variants (JSON). Use the template for correct shape.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-4">
          <div className="flex items-center gap-2">
            <Button onClick={handleDownloadTemplate} variant="outline" size="sm">
              <FileDown className="h-4 w-4" />
              Download template
            </Button>
            <Button onClick={handleExport} disabled={exporting} variant="outline" size="sm">
              <Download className="h-4 w-4" />
              {exporting ? "Exporting..." : "Export CSV"}
            </Button>
            <Label className="text-muted-foreground text-xs">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
                className="mr-1"
              />
              Include inactive in export
            </Label>
          </div>
          <div className="flex items-center gap-2">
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
          </div>
        </CardContent>
        {(catalogueError || importResult) && (
          <CardContent className="pt-0">
            {catalogueError && (
              <p className="text-sm text-destructive">{catalogueError}</p>
            )}
            {importResult && !catalogueError && (
              <p className="text-sm text-muted-foreground">
                {importResult.message}
                {importResult.errors.length > 0 && (
                  <span className="block mt-1">
                    Errors: {importResult.errors.slice(0, 5).map((e) => `Row ${e.row} (${e.name}): ${e.error}`).join("; ")}
                    {importResult.errors.length > 5 && ` and ${importResult.errors.length - 5} more`}
                  </span>
                )}
              </p>
            )}
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>All ingredients</CardTitle>
          <Link to="/ingredients/new">
            <Button size="sm">Add ingredient</Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-center mb-4">
            <Input
              type="search"
              placeholder="Search by name, description or SKU"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
            <Input
              type="text"
              placeholder="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-36"
            />
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
              />
              Include inactive
            </label>
          </div>
          {error && (
            <p className="text-sm text-destructive mb-4">{error}</p>
          )}
          {loading ? (
            <p className="text-muted-foreground">Loading...</p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[80px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell>{p.category}</TableCell>
                      <TableCell>{p.unit}</TableCell>
                      <TableCell className="text-muted-foreground">{p.sku ?? "—"}</TableCell>
                      <TableCell>
                        {p.isActive ? (
                          <span className="text-green-600">Active</span>
                        ) : (
                          <span className="text-muted-foreground">Inactive</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Link to={`/ingredients/${p.id}`}>
                          <Button variant="ghost" size="sm">Edit</Button>
                        </Link>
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
