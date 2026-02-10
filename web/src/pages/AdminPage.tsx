import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { dashboardApi, settingsApi, type DashboardCounts } from '@/api/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function AdminPage() {
  const { user } = useAuth()
  const [counts, setCounts] = useState<DashboardCounts | null>(null)
  const [orgLogoUrl, setOrgLogoUrl] = useState<string | null>(null)

  useEffect(() => {
    dashboardApi.counts().then(setCounts).catch(() => {})
  }, [])

  useEffect(() => {
    settingsApi.getOrganization().then((org) => setOrgLogoUrl(org.logoUrl ?? null)).catch(() => {})
  }, [])

  const orgName = user?.organization?.name ?? '—'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        {orgLogoUrl && (
          <img src={orgLogoUrl} alt="" className="h-12 w-12 rounded-full object-cover border border-border" />
        )}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
          <p className="text-muted-foreground">
            Logged in as {user?.email} ({user?.role?.name}). Organization: {orgName}.
          </p>
        </div>
      </div>

      {counts && counts.sites && counts.sites.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Sites ({counts.locations})</CardTitle>
            <CardDescription>Users on sites are managed from Users; assign locations per user.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-wrap gap-2">
              {counts.sites.map((site) => (
                <li key={site.id} className="text-sm">
                  {site.name}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {counts && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Users in organization</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{counts.users}</p>
              <Link to="/users"><Button variant="link" className="p-0 h-auto">Manage</Button></Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Ingredients</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{counts.ingredients}</p>
              <Link to="/ingredients"><Button variant="link" className="p-0 h-auto">Manage</Button></Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Recipes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{counts.recipes}</p>
              <Link to="/recipes"><Button variant="link" className="p-0 h-auto">Manage</Button></Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Suppliers</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{counts.suppliers}</p>
              <Link to="/suppliers"><Button variant="link" className="p-0 h-auto">Manage</Button></Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{counts.orders}</p>
              <Link to="/orders"><Button variant="link" className="p-0 h-auto">Manage</Button></Link>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Quick links</CardTitle>
          <CardDescription>Reports, settings, organization logo, users, and create new records.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Link to="/reports"><Button variant="outline" size="sm">Reports</Button></Link>
          <Link to="/settings"><Button variant="outline" size="sm">Settings</Button></Link>
          <Link to="/users"><Button variant="outline" size="sm">Users</Button></Link>
          <Link to="/users/new"><Button variant="outline" size="sm">Add user</Button></Link>
          <Link to="/ingredients/new"><Button variant="outline" size="sm">Add ingredient</Button></Link>
          <Link to="/recipes/new"><Button variant="outline" size="sm">New recipe</Button></Link>
          <Link to="/suppliers/new"><Button variant="outline" size="sm">New supplier</Button></Link>
          <Link to="/orders/new"><Button variant="outline" size="sm">New order</Button></Link>
        </CardContent>
      </Card>
    </div>
  )
}
