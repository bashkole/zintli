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
  Package, 
  Plus,
  ArrowRight,
  BarChart3,
  UserPlus,
  ChefHat,
  MapPin,
  Settings
} from 'lucide-react'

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

  const stats = counts
    ? [
        { label: 'Users', value: counts.users, to: '/users', icon: Users, color: 'text-blue-600', bgColor: 'bg-blue-50', borderColor: 'border-blue-200' },
        { label: 'Ingredients', value: counts.ingredients, to: '/ingredients', icon: Utensils, color: 'text-orange-600', bgColor: 'bg-orange-50', borderColor: 'border-orange-200' },
        { label: 'Recipes', value: counts.recipes, to: '/recipes', icon: BookOpen, color: 'text-green-600', bgColor: 'bg-green-50', borderColor: 'border-green-200' },
        { label: 'Suppliers', value: counts.suppliers, to: '/suppliers', icon: Truck, color: 'text-purple-600', bgColor: 'bg-purple-50', borderColor: 'border-purple-200' },
        { label: 'Orders', value: counts.orders, to: '/orders', icon: Package, color: 'text-pink-600', bgColor: 'bg-pink-50', borderColor: 'border-pink-200' },
      ]
    : []

  const quickLinks = [
    { to: '/reports', label: 'Reports', icon: BarChart3, variant: 'outline' as const },
    { to: '/settings', label: 'Settings', icon: Settings, variant: 'outline' as const },
    { to: '/users', label: 'Users', icon: Users, variant: 'outline' as const },
    { to: '/users/new', label: 'Add User', icon: UserPlus, variant: 'default' as const },
    { to: '/ingredients/new', label: 'Add Ingredient', icon: Utensils, variant: 'default' as const },
    { to: '/recipes/new', label: 'New Recipe', icon: ChefHat, variant: 'default' as const },
    { to: '/suppliers/new', label: 'New Supplier', icon: Truck, variant: 'default' as const },
    { to: '/orders/new', label: 'New Order', icon: Package, variant: 'default' as const },
  ]

  return (
    <div className="space-y-6">
      {/* Header with gradient */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-800 text-white p-6">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-20"></div>
        <div className="relative flex flex-wrap items-center gap-4">
          {orgLogoUrl ? (
            <img src={orgLogoUrl} alt="" className="h-16 w-16 rounded-full object-cover border-2 border-white/30" />
          ) : (
            <div className="h-16 w-16 rounded-full bg-white/20 flex items-center justify-center text-2xl font-bold">
              {orgName.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Admin Dashboard</h1>
            <p className="text-white/70 mt-1">
              {user?.email} • {user?.role?.name} • {orgName}
            </p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      {stats.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {stats.map(({ label, value, to, icon: Icon, color, bgColor, borderColor }) => (
            <Link key={to} to={to}>
              <Card className={`hover:shadow-md transition-all duration-200 group border-2 ${borderColor} hover:border-[#2E7D32]/50`}>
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
                  <div className="mt-2">
                    <span className="text-xs text-[#2E7D32] font-medium group-hover:underline">Manage →</span>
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
              <MapPin className="h-4 w-4 text-[#2E7D32]" />
              <CardTitle className="text-base">Sites ({counts.locations})</CardTitle>
            </div>
            <CardDescription>Users on sites are managed from Users; assign locations per user.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-2">
              {counts.sites.map((site) => (
                <span key={site.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 rounded-full text-sm">
                  <MapPin className="h-3 w-3 text-zinc-500" />
                  {site.name}
                </span>
              ))}
              <Link to="/locations">
                <Button variant="link" className="p-0 h-auto flex items-center gap-1">
                  Manage
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Links */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#2E7D32]" />
            <CardTitle>Quick Actions</CardTitle>
          </div>
          <CardDescription>Reports, settings, and create new records.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {quickLinks.map(({ to, label, icon: Icon, variant }) => (
              <Link key={to} to={to}>
                <Button variant={variant} size="sm" className="flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Button>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}