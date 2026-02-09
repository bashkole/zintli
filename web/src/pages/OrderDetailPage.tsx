import { useState, useEffect } from "react"
import { useParams, Link } from "react-router-dom"
import { ordersApi, ingredientsApi, type OrderDetail } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [productNames, setProductNames] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    ordersApi.get(id).then((o) => {
      setOrder(o)
      const ids = [...new Set(o.orderLines.map((l) => l.productId))]
      if (ids.length) ingredientsApi.list({ limit: 500 }).then((d) => { const m: Record<string, string> = {}; d.products.forEach((p) => { m[p.id] = p.name }); setProductNames(m) })
    }).catch((e) => setError(e instanceof Error ? e.message : "Failed to load")).finally(() => setLoading(false))
  }, [id])

  if (loading || !order) return <div className="p-6">{loading ? "Loading..." : "Order not found."}</div>

  return (
    <div className="space-y-6">
      <div><Link to="/orders" className="text-primary hover:underline">Back to orders</Link></div>
      <div className="flex justify-between items-start">
        <h1 className="text-2xl font-semibold tracking-tight">{order.orderNumber}</h1>
        <Link to={`/orders/${order.id}/edit`}><Button variant="outline" size="sm">Edit</Button></Link>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <p className="text-muted-foreground">Status: {order.status} | Total: {order.totalAmount.toFixed(2)}</p>
      {order.notes && <p className="text-sm">{order.notes}</p>}
      <Card>
        <CardHeader><CardTitle>Lines</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Unit price</TableHead>
                <TableHead>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.orderLines.map((l) => (
                <TableRow key={l.id}>
                  <TableCell>{productNames[l.productId] ?? l.productId}</TableCell>
                  <TableCell>{l.quantity}</TableCell>
                  <TableCell>{l.unitPrice.toFixed(4)}</TableCell>
                  <TableCell>{l.totalPrice.toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
