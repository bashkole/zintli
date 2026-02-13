import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { locationsApi, type LocationDetail } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Label } from "@/components/ui/label"

function formatAddress(addr: LocationDetail["address"]): { street: string; city: string; postalCode: string; country: string } {
  const empty = { street: "", city: "", postalCode: "", country: "" }
  if (!addr) return empty
  if (typeof addr === "string") {
    const parts = addr.split(",").map(s => s.trim())
    return { street: parts[0] || "", city: parts[1] || "", postalCode: parts[2] || "", country: "" }
  }
  if (typeof addr !== "object" || addr === null) return empty
  const a = addr as Record<string, unknown>
  const raw = typeof a.raw === "string" ? a.raw : ""
  const city = typeof a.city === "string" ? a.city : ""
  const postalCode = typeof a.postalCode === "string" ? a.postalCode : ""
  const country = typeof a.country === "string" ? a.country : ""
  let street = ""
  if (raw && !city && !postalCode) {
    const parts = raw.split(",").map(s => s.trim())
    street = parts[0] || ""
  } else if (raw) {
    street = raw.split(",")[0]?.trim() ?? ""
  }
  return { street, city, postalCode, country }
}

export default function LocationsListPage() {
  const [locations, setLocations] = useState<LocationDetail[]>([])
  const [includeInactive, setIncludeInactive] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    locationsApi
      .list({ includeInactive })
      .then((data) => {
        if (!cancelled) setLocations(Array.isArray(data) ? data : [])
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [includeInactive])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Sites (Locations)</h1>
        <Link to="/locations/new">
          <Button>Add site</Button>
        </Link>
      </div>
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <Label className="flex items-center gap-2 text-sm font-normal">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
                className="rounded border-input"
              />
              Include inactive
            </Label>
          </div>
          {error && (
            <div className="rounded-md bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 text-sm mb-4">
              {error}
            </div>
          )}
          {loading ? (
            <p className="text-muted-foreground">Loading...</p>
          ) : locations.length === 0 ? (
            <p className="text-muted-foreground">No sites yet. Add one to get started.</p>
          ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Postal Code</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[120px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {locations.map((loc) => {
                    const addr = formatAddress(loc.address)
                    return (
                      <TableRow key={loc.id}>
                        <TableCell className="font-medium">{loc.name}</TableCell>
                        <TableCell className="text-muted-foreground max-w-xs truncate" title={addr.street}>
                          {addr.street || "—"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{addr.city || "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{addr.postalCode || "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{addr.country || "—"}</TableCell>
                        <TableCell>
                          <span className={loc.isActive ? "text-green-600" : "text-muted-foreground"}>
                            {loc.isActive ? "Active" : "Inactive"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Link to={`/locations/${loc.id}`}>
                              <Button variant="ghost" size="sm">
                                View
                              </Button>
                            </Link>
                            <Link to={`/locations/${loc.id}/edit`}>
                              <Button variant="ghost" size="sm">
                                Edit
                              </Button>
                            </Link>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
