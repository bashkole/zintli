import { useState, useEffect } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { locationsApi, type LocationDetail } from "@/api/client"
import { COUNTRIES } from "@/constants/countries"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

function parseAddress(addr: LocationDetail["address"]): { raw: string; street: string; city: string; postalCode: string; country: string } {
  const empty = { raw: "", street: "", city: "", postalCode: "", country: "" }
  if (!addr) return empty
  if (typeof addr === "string") return { ...empty, raw: addr }
  if (typeof addr !== "object" || addr === null) return empty
  const a = addr as Record<string, unknown>
  const raw = typeof a.raw === "string" ? a.raw : ""
  const city = typeof a.city === "string" ? a.city : ""
  const postalCode = typeof a.postalCode === "string" ? a.postalCode : ""
  const country = typeof a.country === "string" ? a.country : ""
  let street = ""
  if (raw && !city && !postalCode) street = raw
  else if (raw) street = raw.split(",")[0]?.trim() ?? ""
  return { raw, street, city, postalCode, country }
}

export default function EditLocationPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [location, setLocation] = useState<LocationDetail | null>(null)
  const [name, setName] = useState("")
  const [address, setAddress] = useState("")
  const [city, setCity] = useState("")
  const [postalCode, setPostalCode] = useState("")
  const [country, setCountry] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    locationsApi
      .get(id)
      .then((loc) => {
        setLocation(loc)
        setName(loc.name)
        const p = parseAddress(loc.address)
        setAddress(p.street || p.raw)
        setCity(p.city)
        setPostalCode(p.postalCode)
        setCountry(p.country)
        setPhone(loc.phone ?? "")
        setEmail(loc.email ?? "")
        setIsActive(loc.isActive)
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false))
  }, [id])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !location) return
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError("Name is required")
      return
    }
    setSaving(true)
    setError(null)
    const rawParts = [address.trim(), city.trim(), postalCode.trim()].filter(Boolean)
    const raw = rawParts.length ? rawParts.join(", ") : ""
    const addr: Record<string, string> = {
      raw: raw,
      country: country,
      city: city.trim(),
      postalCode: postalCode.trim(),
    }
    locationsApi
      .update(id, { name: trimmedName, address: addr, phone: phone.trim() || undefined, email: email.trim() || undefined, isActive })
      .then((loc) => {
        setLocation(loc)
        setName(loc.name)
        const p = parseAddress(loc.address)
        setAddress(p.street || p.raw)
        setCity(p.city)
        setPostalCode(p.postalCode)
        setCountry(p.country)
        setPhone(loc.phone ?? "")
        setEmail(loc.email ?? "")
        setIsActive(loc.isActive)
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to update"))
      .finally(() => setSaving(false))
  }

  const handleDelete = () => {
    if (!id || !window.confirm("Delete this site? This cannot be undone.")) return
    setError(null)
    locationsApi
      .delete(id)
      .then(() => navigate(backTo))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to delete"))
  }

  const isSuperUser = user?.isSuperUser === true
  const backTo = isSuperUser && location && location.organizationId !== user?.organization?.id
    ? "/admin/organizations-sites"
    : "/locations"

  if (loading || !location) {
    return (
      <div className="p-6">
        <Link to="/locations" className="text-primary hover:underline">
          Back to sites
        </Link>
        <p className="mt-4 text-muted-foreground">{loading ? "Loading..." : "Site not found."}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <Link to={backTo} className="text-primary hover:underline">
          Back to sites
        </Link>
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">Edit site: {location.name}</h1>
      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 text-sm">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Site details</CardTitle>
            <CardDescription>Update name, address, and status.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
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
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 123-4567"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="site@example.com"
                className="mt-1"
              />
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
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isActive"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-input"
              />
              <Label htmlFor="isActive" className="font-normal">
                Active
              </Label>
            </div>
          </CardContent>
        </Card>
        <div className="flex gap-2 mt-6">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
          <Link to={backTo}>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            className="ml-auto"
          >
            Delete site
          </Button>
        </div>
      </form>
    </div>
  )
}
