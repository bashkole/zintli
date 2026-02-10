import { useState, useEffect } from "react"
import { useParams, Link } from "react-router-dom"
import { usersApi, type UserDetail, type RoleOption, type LocationOption } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [user, setUser] = useState<UserDetail | null>(null)
  const [roles, setRoles] = useState<RoleOption[]>([])
  const [locations, setLocations] = useState<LocationOption[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    isActive: true,
    roleId: "",
    locationIds: [] as string[],
  })

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    setLoadError(null)
    usersApi
      .get(id)
      .then((u) => {
        if (cancelled) return
        setUser(u)
        setForm({
          firstName: u.firstName ?? "",
          lastName: u.lastName ?? "",
          phone: u.phone ?? "",
          isActive: u.isActive ?? true,
          roleId: u.roleId ?? "",
          locationIds: (u.locationAssignments ?? []).map((a) => a.locationId).filter(Boolean),
        })
      })
      .catch((e) => {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : "Failed to load user")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!id) return
    usersApi.roles().then(setRoles).catch(() => {})
  }, [id])

  useEffect(() => {
    if (!id) return
    usersApi.locations().then(setLocations).catch(() => {})
  }, [id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !user) return
    setSaving(true)
    setError(null)
    usersApi
      .update(id, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.trim() || undefined,
        isActive: form.isActive,
        roleId: form.roleId || undefined,
        locationIds: form.locationIds,
      })
      .then((updated) => setUser(updated))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to update"))
      .finally(() => setSaving(false))
  }

  const toggleLocation = (locId: string) => {
    setForm((f) => ({
      ...f,
      locationIds: f.locationIds.includes(locId)
        ? f.locationIds.filter((x) => x !== locId)
        : [...f.locationIds, locId],
    }))
  }

  if (loading && !user) {
    return (
      <div className="p-6">
        <Link to="/users" className="text-primary hover:underline">Back to users</Link>
        <p className="mt-4 text-muted-foreground">Loading user...</p>
      </div>
    )
  }

  if (loadError && !user) {
    return (
      <div className="p-6">
        <Link to="/users" className="text-primary hover:underline">Back to users</Link>
        <div className="mt-4 rounded-md bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 text-sm">
          {loadError}
        </div>
        <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="p-6">
        <Link to="/users" className="text-primary hover:underline">Back to users</Link>
        <p className="mt-4 text-muted-foreground">User not found.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <Link to="/users" className="text-primary hover:underline">Back to users</Link>
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">Edit user</h1>
      <p className="text-muted-foreground">{user.email}</p>
      {(loadError || error) && (
        <div className="rounded-md bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 text-sm">
          {error || loadError}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Name and contact.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="firstName">First name *</Label>
              <Input
                id="firstName"
                value={form.firstName}
                onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="lastName">Last name *</Label>
              <Input
                id="lastName"
                value={form.lastName}
                onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="mt-1"
              />
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                className="rounded border-input"
              />
              <span className="text-sm font-medium">Active</span>
            </label>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Role</CardTitle>
            <CardDescription>User role in the organization.</CardDescription>
          </CardHeader>
          <CardContent>
            <Label htmlFor="roleId">Role *</Label>
            <select
              id="roleId"
              value={form.roleId}
              onChange={(e) => setForm((f) => ({ ...f, roleId: e.target.value }))}
              required
              className="mt-1 h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
            >
              <option value="">Select role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            {roles.length === 0 && (
              <p className="text-xs text-muted-foreground mt-1">No roles loaded. Save to keep current role.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Locations (sites)</CardTitle>
            <CardDescription>Assign user to sites they can access.</CardDescription>
          </CardHeader>
          <CardContent>
            {locations.length === 0 ? (
              <p className="text-sm text-muted-foreground">No locations in organization, or locations could not be loaded.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {locations.map((loc) => (
                  <label key={loc.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.locationIds.includes(loc.id)}
                      onChange={() => toggleLocation(loc.id)}
                      className="rounded border-input"
                    />
                    {loc.name}
                  </label>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
          <Link to="/users">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
        </div>
      </form>
    </div>
  )
}
