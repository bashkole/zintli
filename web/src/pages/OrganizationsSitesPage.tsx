import { useState, useEffect, useCallback } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { adminApi, locationsApi, type LocationDetail, type OrganizationListItem } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"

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

export default function OrganizationsSitesPage() {
  const { user } = useAuth()
  const isSuperUser = user?.isSuperUser === true

  const [organizations, setOrganizations] = useState<OrganizationListItem[]>([])
  const [selectedOrgId, setSelectedOrgId] = useState<string>("")
  const [locations, setLocations] = useState<LocationDetail[]>([])
  const [includeInactive, setIncludeInactive] = useState(false)
  const [loadingOrgs, setLoadingOrgs] = useState(false)
  const [loadingLocations, setLoadingLocations] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editingOrgId, setEditingOrgId] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [editDomain, setEditDomain] = useState("")
  const [editIsActive, setEditIsActive] = useState(true)
  const [savingOrg, setSavingOrg] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadOrganizations = useCallback(() => {
    if (!isSuperUser) return
    setLoadingOrgs(true)
    setError(null)
    adminApi
      .organizations()
      .then((data) => {
        const list = Array.isArray(data) ? data : []
        setOrganizations(list)
        setSelectedOrgId((prev) => (prev && list.some((o) => o.id === prev) ? prev : list[0]?.id ?? ""))
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load organizations"))
      .finally(() => setLoadingOrgs(false))
  }, [isSuperUser])

  useEffect(() => {
    loadOrganizations()
  }, [loadOrganizations])

  useEffect(() => {
    const orgId = isSuperUser ? selectedOrgId : user?.organization?.id
    if (!orgId) {
      setLocations([])
      return
    }
    setLoadingLocations(true)
    setError(null)
    locationsApi
      .list({
        includeInactive,
        organizationId: isSuperUser ? orgId : undefined,
      })
      .then((data) => setLocations(Array.isArray(data) ? data : []))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load sites"))
      .finally(() => setLoadingLocations(false))
  }, [isSuperUser, selectedOrgId, user?.organization?.id, includeInactive])

  if (!isSuperUser) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">Organizations & Sites</h1>
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground mb-4">
              Organizations and sites management is available to super users only.
            </p>
            <Link to="/locations">
              <Button variant="outline">Go to Sites (your organization)</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const selectedOrg = organizations.find((o) => o.id === selectedOrgId)

  const startEditOrg = (org: OrganizationListItem) => {
    setEditingOrgId(org.id)
    setEditName(org.name)
    setEditDomain(org.domain ?? "")
    setEditIsActive(org.isActive)
  }

  const cancelEditOrg = () => {
    setEditingOrgId(null)
  }

  const saveEditOrg = async () => {
    if (!editingOrgId) return
    setSavingOrg(true)
    setError(null)
    try {
      await adminApi.updateOrganization(editingOrgId, {
        name: editName.trim(),
        domain: editDomain.trim() || null,
        isActive: editIsActive,
      })
      setEditingOrgId(null)
      loadOrganizations()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update organization")
    } finally {
      setSavingOrg(false)
    }
  }

  const handleDeleteOrg = async (org: OrganizationListItem) => {
    if (!window.confirm(`Deactivate organization "${org.name}"? It will no longer be active.`)) return
    setDeletingId(org.id)
    setError(null)
    try {
      await adminApi.deleteOrganization(org.id)
      if (selectedOrgId === org.id) setSelectedOrgId("")
      loadOrganizations()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to deactivate organization")
    } finally {
      setDeletingId(null)
    }
  }

  const handleDeleteLocation = async (loc: LocationDetail) => {
    if (!window.confirm(`Delete site "${loc.name}"? This cannot be undone.`)) return
    setError(null)
    try {
      await locationsApi.delete(loc.id)
      setLocations((prev) => prev.filter((l) => l.id !== loc.id))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete site")
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Organizations & Sites</h1>
      <p className="text-muted-foreground">
        Super user: manage organizations and sites.
      </p>

      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Organizations</CardTitle>
          <CardDescription>Edit or deactivate organizations. Select one to manage its sites below.</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingOrgs ? (
            <p className="text-muted-foreground">Loading organizations...</p>
          ) : organizations.length === 0 ? (
            <p className="text-muted-foreground">No organizations.</p>
          ) : (
            <>
              {editingOrgId ? (
                <div className="mb-4 p-4 rounded-md border bg-muted/30 space-y-3">
                  <h3 className="font-medium">Edit organization</h3>
                  <div className="grid gap-2 max-w-md">
                    <Label>Name</Label>
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                    <Label>Domain (optional)</Label>
                    <Input value={editDomain} onChange={(e) => setEditDomain(e.target.value)} placeholder="example.com" />
                    <Label className="flex items-center gap-2">
                      <input type="checkbox" checked={editIsActive} onChange={(e) => setEditIsActive(e.target.checked)} className="rounded border-input" />
                      Active
                    </Label>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <Button size="sm" onClick={saveEditOrg} disabled={savingOrg}>{savingOrg ? "Saving..." : "Save"}</Button>
                    <Button size="sm" variant="outline" onClick={cancelEditOrg} disabled={savingOrg}>Cancel</Button>
                  </div>
                </div>
              ) : null}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Domain</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[180px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {organizations.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell className="font-medium">{o.name}</TableCell>
                      <TableCell className="text-muted-foreground">{o.domain ?? "—"}</TableCell>
                      <TableCell>
                        <span className={o.isActive ? "text-green-600" : "text-muted-foreground"}>
                          {o.isActive ? "Active" : "Inactive"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" onClick={() => startEditOrg(o)} disabled={!!editingOrgId}>
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleDeleteOrg(o)}
                            disabled={!!editingOrgId || deletingId === o.id}
                          >
                            {deletingId === o.id ? "..." : "Deactivate"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedOrgId(o.id)}
                          >
                            View sites
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Select organization for sites</CardTitle>
          <CardDescription>Choose an organization to view and manage its sites.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-4">
            <select
              value={selectedOrgId}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              className="h-9 min-w-[200px] rounded-md border border-input bg-transparent px-3 py-1 text-sm"
            >
              <option value="">Select organization</option>
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} {!o.isActive ? "(inactive)" : ""}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {selectedOrgId && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Sites: {selectedOrg?.name ?? "—"}</CardTitle>
              <CardDescription>
                {selectedOrg?.name ? `Sites for ${selectedOrg.name}` : "Select an organization above"}
              </CardDescription>
            </div>
            <Link to={selectedOrgId ? `/locations/new?organizationId=${selectedOrgId}` : "/locations/new"}>
              <Button size="sm">Add site</Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4 mb-4">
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
            {loadingLocations ? (
              <p className="text-muted-foreground">Loading sites...</p>
            ) : locations.length === 0 ? (
              <p className="text-muted-foreground">No sites yet. Add one for this organization.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Organization</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Postal Code</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[160px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {locations.map((loc) => {
                    const addr = formatAddress(loc.address)
                    const orgName = organizations.find(o => o.id === loc.organizationId)?.name || "—"
                    return (
                      <TableRow key={loc.id}>
                        <TableCell className="font-medium">{loc.name}</TableCell>
                        <TableCell className="text-muted-foreground">{orgName}</TableCell>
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
                            <Link to={`/locations/${loc.id}/edit`}>
                              <Button variant="ghost" size="sm">Edit</Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() => handleDeleteLocation(loc)}
                            >
                              Delete
                            </Button>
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
      )}
    </div>
  )
}
