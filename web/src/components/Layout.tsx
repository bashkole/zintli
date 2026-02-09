import { Outlet, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'

const nav = [
  { to: '/', label: 'Dashboard' },
  { to: '/ingredients', label: 'Ingredients' },
  { to: '/recipes', label: 'Recipes' },
  { to: '/shopping', label: 'Shopping' },
  { to: '/users', label: 'Users' },
  { to: '/suppliers', label: 'Suppliers' },
  { to: '/orders', label: 'Orders' },
  { to: '/reports', label: 'Reports' },
  { to: '/settings', label: 'Settings' },
  { to: '/admin', label: 'Admin' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 bg-zinc-900 text-zinc-200 py-4 flex flex-col">
        <div className="px-4 pb-4 border-b border-zinc-700">
          <strong className="font-semibold">Zintli Admin</strong>
        </div>
        <nav className="mt-4 flex-1">
          {nav.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className="block py-2.5 px-4 text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto px-4 pt-4 border-t border-zinc-700">
          <div className="text-xs text-zinc-500 mb-2">{user?.email} / {user?.role?.name}</div>
          <Button variant="secondary" size="sm" onClick={handleLogout} className="w-full">
            Logout
          </Button>
        </div>
      </aside>
      <main className="flex-1 p-6 bg-background">
        <Outlet />
      </main>
    </div>
  )
}
