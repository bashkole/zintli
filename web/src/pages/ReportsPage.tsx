import { useEffect, useState } from 'react'
import { reportsApi, type ReportTypeItem } from '@/api/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function ReportsPage() {
  const [types, setTypes] = useState<ReportTypeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [ordersResult, setOrdersResult] = useState<{ byStatus: Record<string, number>; total: number } | null>(null)
  const [runningId, setRunningId] = useState<string | null>(null)

  useEffect(() => {
    reportsApi
      .types()
      .then((r) => setTypes(Array.isArray(r.reportTypes) ? r.reportTypes : []))
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false))
  }, [])

  const runReport = (id: string) => {
    if (id === 'orders') {
      setRunningId(id)
      setError(null)
      reportsApi
        .ordersSummary()
        .then(setOrdersResult)
        .catch((e) => setError(e instanceof Error ? e.message : 'Failed to run report'))
        .finally(() => setRunningId(null))
    }
  }

  if (loading) return <div className="text-muted-foreground">Loading reports...</div>
  if (error && !types.length) return <div className="text-destructive">{error}</div>

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Reports</h1>
      {error && <p className="text-destructive mb-4">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {types.map((t) => (
          <Card key={t.id}>
            <CardHeader>
              <CardTitle>{t.name}</CardTitle>
              <CardDescription>{t.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {t.id === 'orders' ? (
                <Button
                  variant="outline"
                  disabled={runningId === t.id}
                  onClick={() => runReport(t.id)}
                >
                  {runningId === t.id ? 'Running...' : 'Run report'}
                </Button>
              ) : (
                <Button variant="outline" disabled>
                  Run report (coming soon)
                </Button>
              )}
              {t.id === 'orders' && ordersResult && (
                <div className="mt-3 pt-3 border-t text-sm">
                  <p className="font-medium">Total orders: {ordersResult.total}</p>
                  <ul className="list-disc list-inside mt-1 text-muted-foreground">
                    {Object.entries(ordersResult.byStatus).map(([status, count]) => (
                      <li key={status}>{status}: {count}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
