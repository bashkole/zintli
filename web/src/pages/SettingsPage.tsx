import { useEffect, useState } from 'react'
import { settingsApi, type OrganizationSettings, type ProfileSettings } from '@/api/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function SettingsPage() {
  const [org, setOrg] = useState<OrganizationSettings | null>(null)
  const [profile, setProfile] = useState<ProfileSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'organization' | 'profile'>('organization')

  const load = () => {
    setLoading(true)
    setError(null)
    Promise.all([settingsApi.getOrganization(), settingsApi.getProfile()])
      .then(([o, p]) => {
        setOrg(o)
        setProfile(p)
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const handleSaveOrg = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!org) return
    const form = e.currentTarget
    const name = (form.elements.namedItem('orgName') as HTMLInputElement)?.value
    const domain = (form.elements.namedItem('orgDomain') as HTMLInputElement)?.value ?? ''
    setSaving(true)
    settingsApi
      .updateOrganization({ name: name || undefined, domain: domain || null })
      .then(setOrg)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to save'))
      .finally(() => setSaving(false))
  }

  const handleSaveProfile = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!profile) return
    const form = e.currentTarget
    const firstName = (form.elements.namedItem('firstName') as HTMLInputElement)?.value
    const lastName = (form.elements.namedItem('lastName') as HTMLInputElement)?.value
    const phone = (form.elements.namedItem('phone') as HTMLInputElement)?.value ?? ''
    setSaving(true)
    settingsApi
      .updateProfile({ firstName, lastName, phone: phone || null })
      .then(setProfile)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to save'))
      .finally(() => setSaving(false))
  }

  if (loading) return <div className="text-muted-foreground">Loading settings...</div>
  if (error && !org && !profile) return <div className="text-destructive">{error}</div>

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Settings</h1>
      <div className="flex gap-2 mb-6">
        <Button
          variant={activeTab === 'organization' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('organization')}
        >
          Organization
        </Button>
        <Button
          variant={activeTab === 'profile' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setActiveTab('profile')}
        >
          Profile
        </Button>
      </div>
      {error && <p className="text-destructive mb-4">{error}</p>}
      {activeTab === 'organization' && org && (
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Organization</CardTitle>
            <CardDescription>Update your organization details.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveOrg} className="space-y-4">
              <div>
                <Label htmlFor="orgName">Name</Label>
                <Input id="orgName" name="orgName" defaultValue={org.name} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="orgDomain">Domain</Label>
                <Input id="orgDomain" name="orgDomain" defaultValue={org.domain ?? ''} className="mt-1" placeholder="Optional" />
              </div>
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
            </form>
            <div className="border-t pt-4 mt-4">
              <p className="text-sm text-muted-foreground mb-2">Delete organization</p>
              <p className="text-sm text-muted-foreground mb-3">
                Permanently delete this organization and all its data (users, locations, recipes, ingredients, orders, etc.). This cannot be undone.
              </p>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  if (!window.confirm('Permanently delete this organization and all its data? You will be logged out. This cannot be undone.')) return
                  setError(null)
                  settingsApi.deleteOrganization()
                    .then(() => {
                      window.location.href = '/login'
                    })
                    .catch((e) => setError(e instanceof Error ? e.message : 'Failed to delete organization'))
                }}
              >
                Delete organization
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      {activeTab === 'profile' && profile && (
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Update your name and contact.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <Label htmlFor="email">Email (read-only)</Label>
                <Input id="email" value={profile.email} readOnly disabled className="mt-1 bg-muted" />
              </div>
              <div>
                <Label htmlFor="firstName">First name</Label>
                <Input id="firstName" name="firstName" defaultValue={profile.firstName} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="lastName">Last name</Label>
                <Input id="lastName" name="lastName" defaultValue={profile.lastName} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" defaultValue={profile.phone ?? ''} className="mt-1" placeholder="Optional" />
              </div>
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
