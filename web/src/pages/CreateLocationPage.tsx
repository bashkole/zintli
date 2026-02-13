import { useState, useEffect } from "react"
import { useNavigate, Link, useSearchParams } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { locationsApi, usersApi, adminApi, type UserListItem, type OrganizationListItem } from "@/api/client"
import { COUNTRIES } from "@/constants/countries"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function CreateLocationPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const organizationId = searchParams.get("organizationId") ?? undefined
  const isSuperUser = user?.isSuperUser === true

  const [name, setName] = useState("")
  const [address, setAddress] = useState("")
  const [city, setCity] = useState("")
  const [postalCode, setPostalCode] = useState("")
  const [country, setCountry] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Super admin: user assignment
  const [users, setUsers] = useState<UserListItem[]>([])
  const [organizations, setOrganizations] = useState<OrganizationListItem[]>([])
  const [selectedOrgId, setSelectedOrgId] = useState<string>(organizationId || "")
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
  const [loadingUsers, setLoadingUsers] = useState(false)

  // Load organizations for super admin
  useEffect(() => {
    if (!isSuperUser) return
    adminApi.organizations().then((data) => {
      setOrganizations(data)
      if (!selectedOrgId && data.length > 0) {
        setSelectedOrgId(data[0].id)
      }
    }).catch(() => {})
  }, [isSuperUser])

  // Load users when organization is selected (super admin only)
  useEffect(() => {
    if (!isSuperUser || !selectedOrgId) {
      setUsers([])
      return
    }
    setLoadingUsers(true)
    usersApi.list({ organizationId: selectedOrgId, includeInactive: false })
      .then((data) => setUsers(data.users || []))
      .catch(() => setUsers([]))
      .finally(() => setLoadingUsers(false))
  }, [isSuperUser, selectedOrgId])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError("Name is required")
      return
    }
    setSaving(true)
    setError(null)
    const rawParts = [address.trim(), city.trim(), postalCode.trim()].filter(Boolean)
    const raw = rawParts.length ? rawParts.join(", ") : ""
    const addr: Record<string, string> = {}
    if (raw) addr.raw = raw
    if (country) addr.country = country
    if (city.trim()) addr.city = city.trim()
    if (postalCode.trim()) addr.postalCode = postalCode.trim()
    
    const orgId = isSuperUser ? (selectedOrgId || organizationId) : undefined
    
    locationsApi
      .create({ 
        name: trimmedName, 
        address: addr, 
        organizationId: orgId,
        userIds: isSuperUser ? selectedUserIds : undefined 
      })
      .then((loc) => navigate(`/locations/${loc.id}/edit`))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to create"))
      .finally(() => setSaving(false))
  }

  const toggleUserSelection = (userId: string) => {
    setSelectedUserIds(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    )
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <Link
          to={isSuperUser && organizationId ? "/admin/organizations-sites" : "/locations"}
          className="text-primary hover:underline"
        >
          Back to sites
        </Link>
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">Add site</h1>
      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 text-sm">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Site details</CardTitle>
            <CardDescription>Sites (locations) represent physical venues like kitchens or stores.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isSuperUser && (
              <div>
                <Label htmlFor="organization">Organization *</Label>
                <select
                  id="organization"
                  value={selectedOrgId}
                  onChange={(e) => setSelectedOrgId(e.target.value)}
                  required
                  className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                >
                  <option value="">Select organization</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Main Kitchen"
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="123 Main Street"
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="New York"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="postalCode">Postal code</Label>
                <Input
                  id="postalCode"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="10001"
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="country">Country</Label>
              <select
                id="country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
              >
                <option value="">Select country</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>

        {isSuperUser && selectedOrgId && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Assign Users</CardTitle>
              <CardDescription>Select users to assign to this site (optional).</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingUsers ? (
                <p className="text-muted-foreground">Loading users...</p>
              ) : users.length === 0 ? (
                <p className="text-muted-foreground">No active users found in this organization.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {users.map((u) => (
                    <label key={u.id} className="flex items-center gap-2 p-2 hover:bg-muted rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedUserIds.includes(u.id)}
                        onChange={() => toggleUserSelection(u.id)}
                        className="rounded border-input"
                      />
                      <span className="text-sm">
                        {u.firstName} {u.lastName} ({u.email})
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="flex gap-2 mt-6">
          <Button type="submit" disabled={saving || (isSuperUser && !selectedOrgId)}>
            {saving ? "Creating..." : "Create site"}
          </Button>
          <Link to="/locations">
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
        </div>
      </form>
    </div>
  )
}