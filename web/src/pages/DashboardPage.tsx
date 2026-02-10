import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { dashboardApi, settingsApi, type DashboardCounts } from '@/api/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const links: { to: string; label: string }[] = [
  { to: '/ingredients', label: 'Ingredients' },
  { to: '/recipes', label: 'Recipes' },
  { to: '/shopping', label: 'Shopping lists' },
  { to: '/users', label: 'Users' },
  { to: '/suppliers', label: 'Suppliers' },
  { to: '/orders', label: 'Orders' },
  { to: '/reports', label: 'Reports' },
  { to: '/settings', label: 'Settings' },
  { to: '/admin', label: 'Admin' },
]

export default function DashboardPage() {
  const { user } = useAuth()
  const [counts, setCounts] = useState<DashboardCounts | null>(null)
  const [orgName, setOrgName] = useState<string | null>(null)
  const [orgLogoUrl, setOrgLogoUrl] = useState<string | null>(null)

  useEffect(() => {
    dashboardApi.counts().then(setCounts).catch(() => setCounts(null))
  }, [])

  useEffect(() => {
    if (user?.organization?.name) {
      setOrgName(user.organization.name)
    }
    if (!user) {
      setOrgName(null)
      setOrgLogoUrl(null)
      return
    }
    settingsApi
      .getOrganization()
      .then((org) => {
        setOrgName(org.name)
        setOrgLogoUrl(org.logoUrl ?? null)
      })
      .catch(() => setOrgName(null))
  }, [user?.id, user?.organization?.name])

  const displayOrgName = user?.organization?.name ?? orgName ?? ''

  const stats = counts
    ? [
        { label: 'Users in organization', value: counts.users, to: '/users' },
        { label: 'Ingredients', value: counts.ingredients, to: '/ingredients' },
        { label: 'Recipes', value: counts.recipes, to: '/recipes' },
        { label: 'Suppliers', value: counts.suppliers, to: '/suppliers' },
        { label: 'Orders', value: counts.orders, to: '/orders' },
      ]
    : []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        {orgLogoUrl && (
          <img src={orgLogoUrl} alt="" className="h-12 w-12 rounded-full object-cover border border-border" />
        )}
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome, {user?.firstName} {user?.lastName}. {displayOrgName} | {user?.role?.name ?? '—'}
          </p>
        </div>
      </div>

      {counts && counts.sites && counts.sites.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Sites ({counts.locations})</CardTitle>
            <CardDescription>Locations in this organization.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-wrap gap-2">
              {counts.sites.map((site) => (
                <li key={site.id}>
                  <Link to="/settings" className="text-sm text-primary hover:underline">
                    {site.name}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {stats.map(({ label, value, to }) => (
          <Link key={to} to={to}>
            <Card className="hover:bg-muted/50 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{label}</CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-2xl font-semibold">{value}</span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Link to="/reports">
          <Card className="hover:bg-muted/50 transition-colors">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">View and run reports.</p>
            </CardContent>
          </Card>
        </Link>
        <Link to="/settings">
          <Card className="hover:bg-muted/50 transition-colors">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Organization name, logo, profile.</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {stats.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">Unable to load counts. Use the sidebar to open sections.</p>
            <ul className="mt-4 list-disc list-inside text-muted-foreground">
              {links.map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="text-primary hover:underline">{label}</Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
