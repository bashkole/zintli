import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { dashboardApi, settingsApi, type DashboardCounts } from '@/api/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  Users, 
  Utensils, 
  BookOpen, 
  Truck, 
  ShoppingCart, 
  Activity,
  ChefHat,
  Package,
  ArrowRight,
  FileText,
  Settings,
  BarChart3
} from 'lucide-react'

const quickActions = [
  { to: '/ingredients/new', label: 'Add Ingredient', icon: Utensils, color: 'bg-blue-500' },
  { to: '/recipes/new', label: 'New Recipe', icon: ChefHat, color: 'bg-orange-500' },
  { to: '/suppliers/new', label: 'Add Supplier', icon: Truck, color: 'bg-green-500' },
  { to: '/orders/new', label: 'Create Order', icon: ShoppingCart, color: 'bg-purple-500' },
]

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
    if (!user?.id) return
    dashboardApi.counts().then(setCounts).catch(() => setCounts(null))
  }, [user?.id])

  useEffect(() => {
    if (!user) {
      setOrgName(null)
      setOrgLogoUrl(null)
      return
    }
    if (user.organization?.name) {
      setOrgName(user.organization.name)
    }
    settingsApi
      .getOrganization()
      .then((org) => {
        setOrgName(org.name)
        setOrgLogoUrl(org.logoUrl ?? null)
      })
      .catch(() => {
        // Preserve user.organization.name on failure - don't overwrite with null
      })
  }, [user?.id, user?.organization?.name])

  const displayOrgName = user?.organization?.name ?? orgName ?? ''

  const stats = counts
    ? [
        { label: 'Users', value: counts.users, to: '/users', icon: Users, color: 'text-blue-600', bgColor: 'bg-blue-50' },
        { label: 'Ingredients', value: counts.ingredients, to: '/ingredients', icon: Utensils, color: 'text-orange-600', bgColor: 'bg-orange-50' },
        { label: 'Recipes', value: counts.recipes, to: '/recipes', icon: BookOpen, color: 'text-green-600', bgColor: 'bg-green-50' },
        { label: 'Suppliers', value: counts.suppliers, to: '/suppliers', icon: Truck, color: 'text-purple-600', bgColor: 'bg-purple-50' },
        { label: 'Orders', value: counts.orders, to: '/orders', icon: ShoppingCart, color: 'text-pink-600', bgColor: 'bg-pink-50' },
      ]
    : []

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2E7D32] to-[#1B5E20] text-white p-6 md:p-8">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-20"></div>
        <div className="relative flex flex-wrap items-center gap-4">
          {orgLogoUrl ? (
            <img src={orgLogoUrl} alt="" className="h-16 w-16 rounded-full object-cover border-2 border-white/30" />
          ) : (
            <div className="h-16 w-16 rounded-full bg-white/20 flex items-center justify-center text-2xl font-bold">
              {displayOrgName.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Welcome back, {user?.firstName}!</h1>
            <p className="text-white/80 mt-1">
              {displayOrgName} • {user?.role?.name ?? '—'}
            </p>
          </div>
        </div>
        <div className="absolute top-0 right-0 -translate-y-1/4 translate-x-1/4 w-32 h-32 bg-[#FF6F00] rounded-full filter blur-[64px] opacity-30"></div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {quickActions.map(({ to, label, icon: Icon, color }) => (
          <Link key={to} to={to}>
            <Button variant="outline" className="w-full h-auto py-4 flex flex-col items-center gap-2 hover:bg-muted/50 border-2">
              <div className={`${color} text-white p-2 rounded-lg`}>
                <Icon className="h-4 w-4" />
              </div>
              <span className="text-xs font-medium">{label}</span>
            </Button>
          </Link>
        ))}
      </div>

      {/* Stats Grid */}
      {stats.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {stats.map(({ label, value, to, icon: Icon, color, bgColor }) => (
            <Link key={to} to={to}>
              <Card className="hover:shadow-md transition-all duration-200 hover:border-[#2E7D32]/30 group">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className={`${bgColor} ${color} p-3 rounded-xl group-hover:scale-110 transition-transform`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-bold">{value}</p>
                    <p className="text-sm text-muted-foreground">{label}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Sites Card */}
      {counts && counts.sites && counts.sites.length > 0 && (
        <Card className="border-l-4 border-l-[#2E7D32]">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[#2E7D32]" />
              <CardTitle className="text-base">Sites ({counts.locations})</CardTitle>
            </div>
            <CardDescription>Locations in this organization.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {counts.sites.map((site) => (
                <Link 
                  key={site.id} 
                  to="/settings"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 rounded-full text-sm transition-colors"
                >
                  <Package className="h-3 w-3 text-zinc-500" />
                  {site.name}
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Links & Reports */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#2E7D32]" />
              <CardTitle className="text-base">Reports & Analytics</CardTitle>
            </div>
            <CardDescription>View detailed reports and analytics.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/reports">
              <Button className="w-full bg-[#2E7D32] hover:bg-[#1B5E20]">
                <FileText className="mr-2 h-4 w-4" />
                View Reports
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-[#2E7D32]" />
              <CardTitle className="text-base">Settings</CardTitle>
            </div>
            <CardDescription>Manage organization, logo, and profile.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/settings">
              <Button variant="outline" className="w-full">
                <Settings className="mr-2 h-4 w-4" />
                Open Settings
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Activity Summary */}
      {stats.length > 0 && (
        <Card className="bg-gradient-to-br from-zinc-50 to-white">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#2E7D32]" />
              <CardTitle className="text-base">Activity Overview</CardTitle>
            </div>
            <CardDescription>Summary of your organization's data.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                <p className="text-2xl font-bold text-blue-600">{counts?.users || 0}</p>
                <p className="text-xs text-muted-foreground">Active Users</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                <p className="text-2xl font-bold text-orange-600">{counts?.ingredients || 0}</p>
                <p className="text-xs text-muted-foreground">Ingredients</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                <p className="text-2xl font-bold text-green-600">{counts?.recipes || 0}</p>
                <p className="text-xs text-muted-foreground">Recipes</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                <p className="text-2xl font-bold text-purple-600">{counts?.suppliers || 0}</p>
                <p className="text-xs text-muted-foreground">Suppliers</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg shadow-sm">
                <p className="text-2xl font-bold text-pink-600">{counts?.orders || 0}</p>
                <p className="text-xs text-muted-foreground">Orders</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Fallback */}
      {stats.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-muted-foreground mb-4">
              <Activity className="h-4 w-4" />
              <p>Unable to load counts. Use the sidebar to open sections.</p>
            </div>
            <ul className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {links.map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="text-primary hover:underline text-sm flex items-center gap-1">
                    <ArrowRight className="h-3 w-3" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}