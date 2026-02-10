import { useState, useEffect } from "react"
import { useNavigate, Link } from "react-router-dom"
import { usersApi, type RoleOption, type LocationOption } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function CreateUserPage() {
  const navigate = useNavigate()
  const [roles, setRoles] = useState<RoleOption[]>([])
  const [locations, setLocations] = useState<LocationOption[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    phone: "",
    roleId: "",
    locationIds: [] as string[],
  })

  useEffect(() => {
    let cancelled = false
    Promise.all([usersApi.roles(), usersApi.locations()])
      .then(([r, l]) => {
        if (!cancelled) {
          setRoles(r)
          setLocations(l)
        }
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.roleId) {
      setError("Please select a role")
      return
    }
    setSaving(true)
    setError(null)
    usersApi
      .create({
        email: form.email,
        password: form.password,
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone || undefined,
        roleId: form.roleId,
        locationIds: form.locationIds,
      })
      .then(() => navigate("/users"))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to create user"))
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

  if (loading) {
    return (
      <div className="p-6">
        <Link to="/users" className="text-primary hover:underline">Back to users</Link>
        <p className="mt-4 text-muted-foreground">Loading...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <Link to="/users" className="text-primary hover:underline">Back to users</Link>
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">Create user</h1>
      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 text-sm">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Email, password, and name.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                required
                minLength={8}
                className="mt-1"
              />
            </div>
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
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Role & locations</CardTitle>
            <CardDescription>Assign role and which sites the user can access.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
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
            </div>
            <div>
              <Label>Locations</Label>
              <div className="flex flex-col gap-2 mt-2">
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
            </div>
          </CardContent>
        </Card>
        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? "Creating..." : "Create user"}
          </Button>
          <Link to="/users">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
        </div>
      </form>
    </div>
  )
}
