import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { dashboardApi, settingsApi } from '@/api/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const links: { to: string; label: string }[] = [
  { to: '/ingredients', label: 'Ingredients' },
  { to: '/recipes', label: 'Recipes' },
  { to: '/users', label: 'Users' },
  { to: '/suppliers', label: 'Suppliers' },
  { to: '/orders', label: 'Orders' },
]

export default function DashboardPage() {
  const { user } = useAuth()
  const [counts, setCounts] = useState<{ users: number; ingredients: number; recipes: number; suppliers: number; orders: number } | null>(null)
  const [orgName, setOrgName] = useState<string | null>(null)

  useEffect(() => {
    dashboardApi.counts().then(setCounts).catch(() => setCounts(null))
  }, [])

  useEffect(() => {
    const name = user?.organization?.name
    if (name) {
      setOrgName(name)
      return
    }
    if (!user) {
      setOrgName(null)
      return
    }
    settingsApi
      .getOrganization()
      .then((org) => setOrgName(org.name))
      .catch(() => setOrgName(null))
  }, [user?.id, user?.organization?.name])

  const displayOrgName = user?.organization?.name ?? orgName ?? ''

  const stats = counts
    ? [
        { label: 'Users', value: counts.users, to: '/users' },
        { label: 'Ingredients', value: counts.ingredients, to: '/ingredients' },
        { label: 'Recipes', value: counts.recipes, to: '/recipes' },
        { label: 'Suppliers', value: counts.suppliers, to: '/suppliers' },
        { label: 'Orders', value: counts.orders, to: '/orders' },
      ]
    : []

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-2">Dashboard</h1>
      <p className="text-muted-foreground mb-6">
        Welcome, {user?.firstName} {user?.lastName}. {displayOrgName} | {user?.role?.name ?? '—'}
      </p>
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
