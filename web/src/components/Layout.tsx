import { useEffect, useState } from 'react'
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { settingsApi } from '@/api/client'
import { Button } from '@/components/ui/button'
import { ErrorBoundary } from '@/components/ErrorBoundary'

const nav = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/ingredients', label: 'Ingredients', end: false },
  { to: '/recipes', label: 'Recipes', end: false },
  { to: '/shopping', label: 'Shopping', end: false },
  { to: '/users', label: 'Users', end: false },
  { to: '/suppliers', label: 'Suppliers', end: false },
  { to: '/orders', label: 'Orders', end: false },
  { to: '/reports', label: 'Reports', end: false },
  { to: '/settings', label: 'Settings', end: false },
  { to: '/admin', label: 'Admin', end: false },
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
          {nav.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                'block py-2.5 px-4 transition-colors ' +
                (isActive ? 'bg-zinc-800 text-white' : 'text-zinc-300 hover:bg-zinc-800 hover:text-white')
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto px-4 pt-4 border-t border-zinc-700">
          <div className="text-xs text-zinc-500 mb-2">{user?.email} / {user?.role?.name}</div>
          <Button variant="secondary" size="sm" onClick={handleLogout} className="w-full">
            Logout
          </Button>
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
