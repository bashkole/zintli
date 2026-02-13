import { useState, useEffect } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { suppliersApi, type SupplierDetail } from "@/api/client"
import { COUNTRIES } from "@/constants/countries"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function EditSupplierPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [supplier, setSupplier] = useState<SupplierDetail | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [contactPerson, setContactPerson] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [country, setCountry] = useState("")
  const [notes, setNotes] = useState("")
  const [description, setDescription] = useState("")
  const [isActive, setIsActive] = useState(true)

  useEffect(() => {
    if (!id) return
    suppliersApi.get(id).then((s) => {
      setSupplier(s)
      setName(s.name)
      setContactPerson(s.contactPerson ?? "")
      setEmail(s.email ?? "")
      setPhone(s.phone ?? "")
      const addr = s.address as { country?: string } | null
      setCountry(addr?.country ?? "")
      setNotes(s.notes ?? "")
      setDescription(s.description ?? "")
      setIsActive(s.isActive)
    }).catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
  }, [id])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !supplier) return
    if (!name.trim()) { setError("Name is required"); return }
    setSaving(true)
    setError(null)
    suppliersApi.update(id, {
      name: name.trim(),
      contactPerson: contactPerson.trim() || null,
      email: email.trim() || null,
      phone: phone.trim() || null,
      address: country ? { country } : null,
      notes: notes.trim() || null,
      description: description.trim() || null,
      isActive,
    }).then(() => navigate(`/suppliers/${id}`))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to update"))
      .finally(() => setSaving(false))
  }

  if (!supplier) return <div className="p-6">Loading...</div>

  return (
    <div className="space-y-6">
      <div><Link to={`/suppliers/${id}`} className="text-primary hover:underline">Back to supplier</Link></div>
      <h1 className="text-2xl font-semibold tracking-tight">Edit supplier</h1>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <form onSubmit={handleSubmit}>
        <Card className="max-w-xl">
          <CardHeader><CardTitle>Supplier details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required className="mt-1" /></div>
            <div><Label>Contact person</Label><Input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} className="mt-1" /></div>
            <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" /></div>
            <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1" /></div>
            <div>
              <Label>Country</Label>
              <select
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
            <div><Label>Description</Label><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="mt-1 flex w-full rounded-md border border-input px-3 py-2 text-sm" /></div>
            <div><Label>Notes</Label><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="mt-1 flex w-full rounded-md border border-input px-3 py-2 text-sm" /></div>
            <label className="flex items-center gap-2"><input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />Active</label>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
