import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { ordersApi, type OrderListItem } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export default function OrdersListPage() {
  const [items, setItems] = useState<OrderListItem[]>([])
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, pages: 0 })
  const [status, setStatus] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    ordersApi.list({ status: status || undefined, page: pagination.page, limit: pagination.limit })
      .then((data) => { if (!cancelled) { setItems(data.orders); setPagination((p) => ({ ...p, ...data.pagination })) } })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [status, pagination.page, pagination.limit])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle>All orders</CardTitle>
          <Link to="/orders/new"><Button size="sm">New order</Button></Link>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-center mb-4">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 rounded-md border border-input px-3 text-sm">
              <option value="">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="ORDERED">Ordered</option>
              <option value="IN_TRANSIT">In transit</option>
              <option value="DELIVERED">Delivered</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
          {error && <p className="text-sm text-destructive mb-4">{error}</p>}
          {loading ? <p className="text-muted-foreground">Loading...</p> : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order number</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="w-[80px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell className="font-medium">{o.orderNumber}</TableCell>
                      <TableCell>{o.status}</TableCell>
                      <TableCell>{o.totalAmount.toFixed(2)}</TableCell>
                      <TableCell>{o.createdAt ? new Date(o.createdAt).toLocaleDateString() : "—"}</TableCell>
                      <TableCell className="flex gap-2">
                        <Link to={`/orders/${o.id}`}><Button variant="ghost" size="sm">View</Button></Link>
                        <Link to={`/orders/${o.id}/edit`}><Button variant="ghost" size="sm">Edit</Button></Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {pagination.pages > 1 && (
                <div className="flex items-center gap-4 mt-4">
                  <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}>Previous</Button>
                  <span className="text-sm text-muted-foreground">Page {pagination.page} of {pagination.pages} ({pagination.total} total)</span>
                  <Button variant="outline" size="sm" disabled={pagination.page >= pagination.pages} onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}>Next</Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
