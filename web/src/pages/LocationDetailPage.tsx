import { useState, useEffect } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import { locationsApi, usersApi, suppliersApi, type LocationUserItem, type LocationSupplierItem, type UserListItem, type SupplierListItem } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { MapPin, Users, Truck, ArrowLeft, Plus, Trash2, Mail, Phone } from "lucide-react"

export default function LocationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [location, setLocation] = useState<{ id: string; name: string; address: Record<string, unknown> | string; phone?: string | null; email?: string | null; isActive: boolean } | null>(null)
  const [users, setUsers] = useState<LocationUserItem[]>([])
  const [suppliers, setSuppliers] = useState<LocationSupplierItem[]>([])
  const [availableUsers, setAvailableUsers] = useState<UserListItem[]>([])
  const [availableSuppliers, setAvailableSuppliers] = useState<SupplierListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<"details" | "users" | "suppliers">("details")
  const [showAddUser, setShowAddUser] = useState(false)
  const [showAddSupplier, setShowAddSupplier] = useState(false)

  useEffect(() => {
    if (!id) return
    loadLocationData()
  }, [id])

  const loadLocationData = async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const [locationData, usersData, suppliersData] = await Promise.all([
        locationsApi.get(id),
        locationsApi.listUsers(id),
        locationsApi.listSuppliers(id),
      ])
      setLocation(locationData)
      setUsers(usersData)
      setSuppliers(suppliersData)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load location data")
    } finally {
      setLoading(false)
    }
  }

  const loadAvailableUsers = async () => {
    try {
      const data = await usersApi.list()
      // Filter out users already assigned to this location
      const assignedUserIds = new Set(users.map(u => u.userId))
      setAvailableUsers(data.users.filter(u => !assignedUserIds.has(u.id)))
      setShowAddUser(true)
    } catch (e) {
      console.error("Failed to load available users:", e)
    }
  }

  const loadAvailableSuppliers = async () => {
    try {
      const data = await suppliersApi.list()
      // Filter out suppliers already added to this location
      const addedSupplierIds = new Set(suppliers.map(s => s.supplierId))
      setAvailableSuppliers(data.suppliers.filter(s => !addedSupplierIds.has(s.id)))
      setShowAddSupplier(true)
    } catch (e) {
      console.error("Failed to load available suppliers:", e)
    }
  }

  const handleAssignUser = async (userId: string) => {
    if (!id) return
    try {
      await locationsApi.assignUser(id, userId)
      setShowAddUser(false)
      loadLocationData()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to assign user")
    }
  }

  const handleRemoveUser = async (userId: string) => {
    if (!id) return
    try {
      await locationsApi.removeUser(id, userId)
      loadLocationData()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to remove user")
    }
  }

  const handleAddSupplier = async (supplierId: string) => {
    if (!id) return
    try {
      await locationsApi.addSupplier(id, supplierId)
      setShowAddSupplier(false)
      loadLocationData()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to add supplier")
    }
  }

  const handleRemoveSupplier = async (supplierId: string) => {
    if (!id) return
    try {
      await locationsApi.removeSupplier(id, supplierId)
      loadLocationData()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to remove supplier")
    }
  }

  const handleDelete = async () => {
    if (!id || !confirm("Are you sure you want to delete this location?")) return
    try {
      await locationsApi.delete(id)
      navigate("/locations")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete location")
    }
  }

  if (loading) {
    return <div className="p-8">Loading...</div>
  }

  if (error || !location) {
    return (
      <div className="p-8">
        <div className="text-red-600 mb-4">{error || "Location not found"}</div>
        <Link to="/locations">
          <Button variant="outline">← Back to Locations</Button>
        </Link>
      </div>
    )
  }

  const getAddressString = () => {
    if (!location.address) return 'No address'
    if (typeof location.address === 'string') return location.address
    const { street, city, country } = location.address as Record<string, string>
    return [street, city, country].filter(Boolean).join(', ') || 'No address'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/locations">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
              <MapPin className="h-6 w-6" />
              {location.name}
            </h1>
            <p className="text-muted-foreground">{getAddressString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/locations/${id}/edit`}>
            <Button variant="outline">Edit Location</Button>
          </Link>
          <Button variant="destructive" onClick={handleDelete}>Delete</Button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-md">{error}</div>
      )}

      {/* Tab Navigation */}
      <div className="border-b">
        <div className="flex space-x-4">
          <button
            onClick={() => setActiveTab("details")}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "details"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Details
          </button>
          <button
            onClick={() => setActiveTab("users")}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === "users"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="h-4 w-4" />
            Users ({users.length})
          </button>
          <button
            onClick={() => setActiveTab("suppliers")}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === "suppliers"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Truck className="h-4 w-4" />
            Suppliers ({suppliers.length})
          </button>
        </div>
      </div>

      {/* Details Tab */}
      {activeTab === "details" && (
        <Card>
          <CardHeader>
            <CardTitle>Location Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Status</label>
                <div>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    location.isActive 
                      ? "bg-green-100 text-green-800" 
                      : "bg-gray-100 text-gray-800"
                  }`}>
                    {location.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
              {location.phone && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Phone</label>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    {location.phone}
                  </div>
                </div>
              )}
              {location.email && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Email</label>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    {location.email}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Users Tab */}
      {activeTab === "users" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Assigned Users</CardTitle>
              <CardDescription>Users who have access to this location</CardDescription>
            </div>
            {!showAddUser ? (
              <Button size="sm" onClick={loadAvailableUsers}>
                <Plus className="h-4 w-4 mr-2" />
                Assign User
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setShowAddUser(false)}>
                Cancel
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {showAddUser && (
              <div className="mb-6 p-4 border rounded-lg bg-muted/50">
                <h3 className="font-medium mb-3">Select a user to assign:</h3>
                <div className="max-h-[300px] overflow-y-auto space-y-2">
                  {availableUsers.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">
                      No available users to assign
                    </p>
                  ) : (
                    availableUsers.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent cursor-pointer bg-background"
                        onClick={() => handleAssignUser(user.id)}
                      >
                        <div>
                          <p className="font-medium">{user.firstName} {user.lastName}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                        <Plus className="h-4 w-4 text-muted-foreground" />
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {users.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No users assigned to this location yet
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Assigned</TableHead>
                    <TableHead className="w-[100px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.userName}</TableCell>
                      <TableCell>{user.userEmail}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border">
                          {user.userRole || "No Role"}
                        </span>
                      </TableCell>
                      <TableCell>
                        {user.assignedAt ? new Date(user.assignedAt).toLocaleDateString() : "Unknown"}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveUser(user.userId)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Suppliers Tab */}
      {activeTab === "suppliers" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Available Suppliers</CardTitle>
              <CardDescription>Suppliers linked to this location</CardDescription>
            </div>
            {!showAddSupplier ? (
              <Button size="sm" onClick={loadAvailableSuppliers}>
                <Plus className="h-4 w-4 mr-2" />
                Add Supplier
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setShowAddSupplier(false)}>
                Cancel
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {showAddSupplier && (
              <div className="mb-6 p-4 border rounded-lg bg-muted/50">
                <h3 className="font-medium mb-3">Select a supplier to add:</h3>
                <div className="max-h-[300px] overflow-y-auto space-y-2">
                  {availableSuppliers.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">
                      No available suppliers to add
                    </p>
                  ) : (
                    availableSuppliers.map((supplier) => (
                      <div
                        key={supplier.id}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent cursor-pointer bg-background"
                        onClick={() => handleAddSupplier(supplier.id)}
                      >
                        <div>
                          <p className="font-medium">{supplier.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {supplier.contactPerson || supplier.email || "No contact info"}
                          </p>
                        </div>
                        <Plus className="h-4 w-4 text-muted-foreground" />
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {suppliers.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No suppliers added to this location yet
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Account #</TableHead>
                    <TableHead>Added</TableHead>
                    <TableHead className="w-[100px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suppliers.map((supplier) => (
                    <TableRow key={supplier.id}>
                      <TableCell className="font-medium">{supplier.supplierName}</TableCell>
                      <TableCell>{supplier.supplierContact || "—"}</TableCell>
                      <TableCell>{supplier.accountNumber || "—"}</TableCell>
                      <TableCell>
                        {supplier.createdAt ? new Date(supplier.createdAt).toLocaleDateString() : "Unknown"}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveSupplier(supplier.supplierId)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}