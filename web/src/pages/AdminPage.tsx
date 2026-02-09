import { useAuth } from '@/contexts/AuthContext'

export default function AdminPage() {
  const { user } = useAuth()

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Admin</h1>
      <p className="text-muted-foreground mb-4">
        Logged in as {user?.email} ({user?.role?.name}). Organization: {user?.organization?.name ?? '—'}.
      </p>
      <div className="rounded-lg border bg-card p-6 max-w-lg">
        <h2 className="font-medium mb-2">Admin area</h2>
        <p className="text-sm text-muted-foreground">
          Organization and role management are available via Users and Settings. A dedicated super-admin
          view (e.g. list all organizations) can be added here when required.
        </p>
      </div>
    </div>
  )
}
