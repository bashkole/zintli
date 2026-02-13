import { useEffect, useState } from 'react'
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { settingsApi } from '@/api/client'
import { Button } from '@/components/ui/button'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { 
  LayoutDashboard, 
  Utensils, 
  BookOpen, 
  ShoppingCart, 
  Users, 
  MapPin, 
  Truck, 
  Package, 
  BarChart3, 
  Settings, 
  Building2, 
  Shield,
  LogOut,
  Globe
} from 'lucide-react'
import { LucideIcon } from 'lucide-react'

interface NavItem {
  to: string;
  label: string;
  end: boolean;
  icon: LucideIcon;
  superUserOnly?: boolean;
}

const navItems: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', end: true, icon: LayoutDashboard },
  { to: '/ingredients', label: 'Ingredients', end: false, icon: Utensils },
  { to: '/recipes', label: 'Recipes', end: false, icon: BookOpen },
  { to: '/shopping', label: 'Shopping', end: false, icon: ShoppingCart },
  { to: '/users', label: 'Users', end: false, icon: Users },
  { to: '/locations', label: 'Sites', end: false, icon: MapPin },
  { to: '/suppliers', label: 'Suppliers', end: false, icon: Truck },
  { to: '/orders', label: 'Orders', end: false, icon: Package },
  { to: '/reports', label: 'Reports', end: false, icon: BarChart3 },
  { to: '/settings', label: 'Settings', end: false, icon: Settings },
  { to: '/admin/organizations-sites', label: 'Organizations & Sites', end: false, icon: Building2, superUserOnly: true },
  { to: '/admin', label: 'Admin', end: false, icon: Shield },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [org, setOrg] = useState<{ name: string; logoUrl?: string | null } | null>(null)

  useEffect(() => {
    if (!user) {
      setOrg(null)
      return
    }
    if (user?.organization?.name) {
      setOrg({ name: user.organization.name, logoUrl: (user.organization as { logoUrl?: string }).logoUrl })
    }
    settingsApi.getOrganization().then((o) => setOrg({ name: o.name, logoUrl: o.logoUrl })).catch(() => {})
  }, [user?.id, user?.organization?.name])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const orgName = org?.name ?? user?.organization?.name ?? 'Organization'

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 bg-zinc-900 text-zinc-200 py-4 flex flex-col shrink-0">
        <div className="px-4 pb-4 border-b border-zinc-700">
          <Link to="/" className="flex items-center gap-2">
            {org?.logoUrl ? (
              <img src={org.logoUrl} alt="" className="h-8 w-8 rounded-full object-cover border border-zinc-600" />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-700 text-sm font-semibold">
                {orgName.charAt(0).toUpperCase()}
              </span>
            )}
            <strong className="font-semibold truncate">{orgName}</strong>
          </Link>
        </div>
        <nav className="mt-4 flex-1 overflow-y-auto" aria-label="Main">
          {navItems.filter((item) => !item.superUserOnly || user?.isSuperUser).map(({ to, label, end, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                'flex items-center gap-3 py-2.5 px-4 transition-colors ' +
                (isActive ? 'bg-zinc-800 text-white' : 'text-zinc-300 hover:bg-zinc-800 hover:text-white')
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto px-4 pt-4 border-t border-zinc-700">
          <div className="text-xs text-zinc-500 mb-2 flex items-center gap-1">
            <span className="truncate">{user?.email}</span>
            <span className="text-zinc-600">•</span>
            <span className="shrink-0">{user?.role?.name}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={handleLogout} className="w-full mb-3 flex items-center gap-2">
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </Button>
          <div className="flex gap-3 text-xs">
            <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-zinc-500 hover:text-zinc-300 transition-colors">
              <Globe className="h-3 w-3" />
              Website
            </a>
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-zinc-300 transition-colors">
              Privacy
            </a>
            <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-zinc-300 transition-colors">
              Terms
            </a>
          </div>
        </div>
      </aside>
      <main className="flex-1 p-6 bg-background min-w-0">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  )
}
