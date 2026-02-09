import { useState, useEffect } from "react"
import { useParams, Link } from "react-router-dom"
import { suppliersApi, usersApi, type SupplierDetail } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function SupplierDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [supplier, setSupplier] = useState<SupplierDetail | null>(null)
  const [locationNames, setLocationNames] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    suppliersApi.get(id).then((s) => {
      setSupplier(s)
      usersApi.locations().then((locs) => {
        const m: Record<string, string> = {}
        locs.forEach((l) => { m[l.id] = l.name })
        setLocationNames(m)
      })
    }).catch((e) => setError(e instanceof Error ? e.message : "Failed to load")).finally(() => setLoading(false))
  }, [id])

  const handleDelete = () => {
    if (!id || !confirm("Delete this supplier? This cannot be undone.")) return
    suppliersApi.delete(id).then(() => { window.location.href = "/suppliers" }).catch((e) => setError(e instanceof Error ? e.message : "Failed to delete"))
  }

  if (loading || !supplier) return <div className="p-6">{loading ? "Loading..." : "Supplier not found."}</div>

  return (
    <div className="space-y-6">
      <div><Link to="/suppliers" className="text-primary hover:underline">Back to suppliers</Link></div>
      <div className="flex justify-between items-start">
        <h1 className="text-2xl font-semibold tracking-tight">{supplier.name}</h1>
        <div className="flex gap-2">
          <Link to={`/suppliers/${supplier.id}/edit`}><Button variant="outline" size="sm">Edit</Button></Link>
          <Button variant="destructive" size="sm" onClick={handleDelete}>Delete</Button>
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {(supplier.contactPerson || supplier.email || supplier.phone) && (
        <p className="text-muted-foreground">
          {supplier.contactPerson && `Contact: ${supplier.contactPerson}`}
          {supplier.email && ` | ${supplier.email}`}
          {supplier.phone && ` | ${supplier.phone}`}
        </p>
      )}
      {supplier.description && <p className="text-sm">{supplier.description}</p>}
      <Card>
        <CardHeader><CardTitle>Accounts by location</CardTitle></CardHeader>
        <CardContent>
          {supplier.accounts.length === 0 ? (
            <p className="text-muted-foreground">No accounts yet.</p>
          ) : (
            <ul className="space-y-2">
              {supplier.accounts.map((a) => (
                <li key={a.id} className="flex justify-between items-center py-2 border-b border-border last:border-0">
                  <span>{locationNames[a.locationId] ?? a.locationId}</span>
                  <span className="text-muted-foreground text-sm">{a.accountNumber ?? "—"} {a.creditTerms ? `| ${a.creditTerms}` : ""}</span>
                  {!a.isActive && <span className="text-muted-foreground text-xs">Inactive</span>}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
