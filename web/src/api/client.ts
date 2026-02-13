const API_BASE = '/api/v1'

// Token refresh state
let isRefreshing = false
let refreshSubscribers: Array<(token: string) => void> = []

function subscribeTokenRefresh(callback: (token: string) => void) {
  refreshSubscribers.push(callback)
}

function onTokenRefreshed(newToken: string) {
  refreshSubscribers.forEach((callback) => callback(newToken))
  refreshSubscribers = []
}

export interface LoginResponse {
  user: {
    id: string
    email: string
    firstName: string
    lastName: string
    organization: { id: string; name: string; isActive: boolean } | null
    role: { id: string; name: string; description: string | null } | null
    emailVerified: boolean
    lastLoginAt: string | null
  }
  tokens: {
    accessToken: string
    refreshToken: string
    expiresIn: string
  }
}

export interface UserMe {
  id: string
  email: string
  firstName: string
  lastName: string
  organization: { id: string; name: string; isActive: boolean } | null
  role: { id: string; name: string; description: string | null } | null
  emailVerified: boolean
  lastLoginAt: string | null
  isSuperUser?: boolean
}

function getStoredAccessToken(): string | null {
  return localStorage.getItem('zintli_access_token')
}

function getStoredRefreshToken(): string | null {
  return localStorage.getItem('zintli_refresh_token')
}

function setStoredTokens(access: string, refresh: string): void {
  localStorage.setItem('zintli_access_token', access)
  localStorage.setItem('zintli_refresh_token', refresh)
}

function clearStoredTokens(): void {
  localStorage.removeItem('zintli_access_token')
  localStorage.removeItem('zintli_refresh_token')
}

export const authApi = {
  checkOrganizationNameAvailable: async (name: string): Promise<{ available: boolean }> => {
    const url = `${API_BASE}/auth/organization-name-available?name=${encodeURIComponent(name.trim())}`
    try {
      const res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' } })
      const text = await res.text()
      if (!res.ok) return { available: true }
      let json: { available?: boolean; data?: { available?: boolean } }
      try {
        json = text ? JSON.parse(text) : {}
      } catch {
        return { available: true }
      }
      const available = json?.available === true || json?.data?.available === true
      return { available }
    } catch {
      return { available: true }
    }
  },
  signup: async (data: {
    organizationName: string
    email: string
    firstName?: string
    lastName?: string
  }): Promise<{
    user: LoginResponse['user'] | null
    generatedPassword: string
    requiresEmailVerification: boolean
  }> => {
    const res = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        organizationName: data.organizationName.trim(),
        email: data.email.trim(),
        firstName: data.firstName?.trim() ?? '',
        lastName: data.lastName?.trim() ?? '',
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      const msg = err.detail ?? err.error?.message ?? (typeof err.message === 'string' ? err.message : null) ?? 'Signup failed'
      throw new Error(msg)
    }
    const json = await res.json()
    return json.data
  },
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }))
      throw new Error(err.detail || 'Login failed')
    }
    return res.json()
  },
  refresh: async (): Promise<LoginResponse> => {
    const refreshToken = getStoredRefreshToken()
    if (!refreshToken) throw new Error('No refresh token')
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    if (!res.ok) {
      clearStoredTokens()
      throw new Error('Session expired')
    }
    const data = await res.json()
    // Update stored tokens with new ones
    setStoredTokens(data.tokens.accessToken, data.tokens.refreshToken)
    return data
  },
  logout: async (): Promise<void> => {
    const refreshToken = getStoredRefreshToken()
    if (refreshToken) {
      try {
        await fetch(`${API_BASE}/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        })
      } catch {
        // ignore
      }
      clearStoredTokens()
    }
  },
  me: async (): Promise<UserMe> => {
    const token = getStoredAccessToken()
    if (!token) throw new Error('Not authenticated')
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.status === 401) {
      clearStoredTokens()
      throw new Error('Session expired')
    }
    if (!res.ok) throw new Error('Failed to fetch user')
    return res.json()
  },
  getStoredAccessToken,
  getStoredRefreshToken,
  setStoredTokens,
  clearStoredTokens,
}

export async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const token = getStoredAccessToken()
  const headers = new Headers(init?.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)

  // First attempt
  let res = await fetch(input, { ...init, headers })

  // If 401, try to refresh token and retry
  if (res.status === 401) {
    const refreshToken = getStoredRefreshToken()
    if (!refreshToken) {
      clearStoredTokens()
      throw new Error('Session expired')
    }

    // If already refreshing, wait for it to complete
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        subscribeTokenRefresh((newToken) => {
          headers.set('Authorization', `Bearer ${newToken}`)
          fetch(input, { ...init, headers }).then(resolve).catch(reject)
        })
      })
    }

    isRefreshing = true

    try {
      // Attempt to refresh the token
      const refreshData = await authApi.refresh()
      const newToken = refreshData.tokens.accessToken

      // Notify subscribers
      onTokenRefreshed(newToken)

      // Retry the original request with new token
      headers.set('Authorization', `Bearer ${newToken}`)
      res = await fetch(input, { ...init, headers })

      if (res.status === 401) {
        // Still 401 after refresh, clear tokens and throw
        clearStoredTokens()
        throw new Error('Session expired')
      }

      return res
    } catch (refreshError) {
      // Refresh failed, clear tokens
      clearStoredTokens()
      throw new Error('Session expired')
    } finally {
      isRefreshing = false
    }
  }

  return res
}

export interface UserListItem {
  id: string
  email: string
  firstName: string
  lastName: string
  isActive: boolean
  emailVerified: boolean
  organizationId: string
  roleId: string
  createdAt: string
  role: { id: string; name: string; description: string | null } | null
  organization: { id: string; name: string; isActive: boolean } | null
}

export interface UserDetail extends UserListItem {
  phone: string | null
  updatedAt: string | null
  lastLoginAt: string | null
  locationAssignments: Array<{ id: string; locationId: string; assignedAt: string | null; locationName: string | null }>
}

export interface RoleOption {
  id: string
  name: string
  description: string | null
}

export interface LocationOption {
  id: string
  name: string
  address: unknown
  isActive: boolean
  organizationId: string
}

export const usersApi = {
  list: async (params?: { search?: string; role?: string; includeInactive?: boolean; page?: number; limit?: number; organizationId?: string }) => {
    const sp = new URLSearchParams()
    if (params?.search) sp.set('search', params.search)
    if (params?.role) sp.set('role', params.role)
    if (params?.includeInactive) sp.set('includeInactive', 'true')
    if (params?.page) sp.set('page', String(params.page))
    if (params?.limit) sp.set('limit', String(params.limit))
    if (params?.organizationId) sp.set('organizationId', params.organizationId)
    const res = await authFetch(`${API_BASE}/users?${sp}`)
    if (!res.ok) throw new Error('Failed to fetch users')
    return res.json() as Promise<{ users: UserListItem[]; pagination: { page: number; limit: number; total: number; pages: number } }>
  },
  get: async (id: string) => {
    const res = await authFetch(`${API_BASE}/users/${id}`)
    if (!res.ok) throw new Error('Failed to fetch user')
    return res.json() as Promise<UserDetail>
  },
  roles: async () => {
    const res = await authFetch(`${API_BASE}/users/roles`)
    if (!res.ok) throw new Error('Failed to fetch roles')
    return res.json() as Promise<RoleOption[]>
  },
  locations: async () => {
    const res = await authFetch(`${API_BASE}/users/locations`)
    if (!res.ok) throw new Error('Failed to fetch locations')
    return res.json() as Promise<LocationOption[]>
  },
  create: async (data: { email: string; password: string; firstName: string; lastName: string; roleId: string; locationIds?: string[]; phone?: string }) => {
    const res = await authFetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: data.email,
        password: data.password,
        first_name: data.firstName,
        last_name: data.lastName,
        role_id: data.roleId,
        locationIds: data.locationIds ?? [],
        phone: data.phone ?? null,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to create user')
    }
    return res.json() as Promise<UserDetail>
  },
  update: async (id: string, data: { firstName?: string; lastName?: string; phone?: string; isActive?: boolean; roleId?: string; locationIds?: string[] }) => {
    const res = await authFetch(`${API_BASE}/users/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        first_name: data.firstName,
        last_name: data.lastName,
        phone: data.phone,
        is_active: data.isActive,
        role_id: data.roleId,
        locationIds: data.locationIds,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to update user')
    }
    return res.json() as Promise<UserDetail>
  },
}

export interface OrganizationListItem {
  id: string
  name: string
  domain: string | null
  isActive: boolean
}

export const adminApi = {
  organizations: async () => {
    const res = await authFetch(`${API_BASE}/admin/organizations`)
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to fetch organizations')
    }
    return res.json() as Promise<OrganizationListItem[]>
  },
  getOrganization: async (id: string) => {
    const res = await authFetch(`${API_BASE}/admin/organizations/${id}`)
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to fetch organization')
    }
    return res.json() as Promise<OrganizationListItem>
  },
  updateOrganization: async (id: string, data: { name?: string; domain?: string | null; isActive?: boolean }) => {
    const res = await authFetch(`${API_BASE}/admin/organizations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        domain: data.domain ?? null,
        isActive: data.isActive,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to update organization')
    }
    return res.json() as Promise<OrganizationListItem>
  },
  deleteOrganization: async (id: string) => {
    const res = await authFetch(`${API_BASE}/admin/organizations/${id}`, { method: 'DELETE' })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to delete organization')
    }
  },
}

export interface LocationDetail {
  id: string
  name: string
  address: Record<string, unknown> | string
  settings?: Record<string, unknown>
  phone?: string | null
  email?: string | null
  isActive: boolean
  organizationId: string
}

export interface LocationUserItem {
  id: string
  userId: string
  locationId: string
  isActive: boolean
  assignedAt: string | null
  assignedBy: string | null
  userName: string
  userEmail: string
  userRole: string | null
}

export interface LocationSupplierItem {
  id: string
  supplierId: string
  locationId: string
  accountNumber: string | null
  isActive: boolean
  createdAt: string | null
  supplierName: string
  supplierContact: string | null
}

export const locationsApi = {
  list: async (params?: { includeInactive?: boolean; organizationId?: string }) => {
    const sp = new URLSearchParams()
    if (params?.includeInactive) sp.set('includeInactive', 'true')
    if (params?.organizationId) sp.set('organizationId', params.organizationId)
    const res = await authFetch(`${API_BASE}/locations?${sp}`)
    if (!res.ok) throw new Error('Failed to fetch locations')
    return res.json() as Promise<LocationDetail[]>
  },
  get: async (id: string) => {
    const res = await authFetch(`${API_BASE}/locations/${id}`)
    if (!res.ok) throw new Error('Failed to fetch location')
    return res.json() as Promise<LocationDetail>
  },
  create: async (data: { name: string; address?: Record<string, unknown> | string; organizationId?: string; userIds?: string[] }) => {
    const res = await authFetch(`${API_BASE}/locations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        name: data.name, 
        address: data.address ?? {}, 
        organization_id: data.organizationId ?? null,
        user_ids: data.userIds ?? [] 
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to create location')
    }
    return res.json() as Promise<LocationDetail>
  },
  update: async (id: string, data: { name?: string; address?: Record<string, unknown> | string; phone?: string; email?: string; isActive?: boolean }) => {
    const res = await authFetch(`${API_BASE}/locations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        address: data.address,
        phone: data.phone,
        email: data.email,
        isActive: data.isActive,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to update location')
    }
    return res.json() as Promise<LocationDetail>
  },
  delete: async (id: string) => {
    const res = await authFetch(`${API_BASE}/locations/${id}`, { method: 'DELETE' })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to delete location')
    }
  },
  // Location User Management
  listUsers: async (locationId: string) => {
    const res = await authFetch(`${API_BASE}/locations/${locationId}/users`)
    if (!res.ok) throw new Error('Failed to fetch location users')
    return res.json() as Promise<LocationUserItem[]>
  },
  assignUser: async (locationId: string, userId: string) => {
    const res = await authFetch(`${API_BASE}/locations/${locationId}/users/${userId}`, {
      method: 'POST',
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to assign user to location')
    }
    return res.json() as Promise<LocationUserItem>
  },
  removeUser: async (locationId: string, userId: string) => {
    const res = await authFetch(`${API_BASE}/locations/${locationId}/users/${userId}`, {
      method: 'DELETE',
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to remove user from location')
    }
  },
  // Location Supplier Management
  listSuppliers: async (locationId: string) => {
    const res = await authFetch(`${API_BASE}/locations/${locationId}/suppliers`)
    if (!res.ok) throw new Error('Failed to fetch location suppliers')
    return res.json() as Promise<LocationSupplierItem[]>
  },
  addSupplier: async (locationId: string, supplierId: string) => {
    const res = await authFetch(`${API_BASE}/locations/${locationId}/suppliers/${supplierId}`, {
      method: 'POST',
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to add supplier to location')
    }
    return res.json() as Promise<LocationSupplierItem>
  },
  removeSupplier: async (locationId: string, supplierId: string) => {
    const res = await authFetch(`${API_BASE}/locations/${locationId}/suppliers/${supplierId}`, {
      method: 'DELETE',
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to remove supplier from location')
    }
  },
}

export interface IngredientListItem {
  id: string
  name: string
  description: string | null
  category: string
  sku: string | null
  unit: string
  organizationId: string
  isActive: boolean
  createdAt: string
}

export interface IngredientDetail extends IngredientListItem {
  updatedAt: string | null
  barcode?: string | null
  tax_type?: string | null
  upc?: string | null
  package_variants?: Array<{ barcode?: string; size?: string; price?: number }> | null
  unit_equivalency?: { base_quantity?: number; base_unit?: string; equivalent_quantity?: number; equivalent_unit?: string } | null
  nutritional_info?: { calories?: number; protein?: number; carbs?: number; fat?: number; fiber?: number; sodium?: number } | null
  pack_size?: number | null
  cost_per_pack?: number | null
  pack_unit?: string | null
  preferred_unit?: string | null
  preferred_supplier_id?: string | null
}

export interface UnitOption {
  id: string
  name: string
}

export const ingredientsApi = {
  list: async (params?: { search?: string; category?: string; includeInactive?: boolean; organizationId?: string; page?: number; limit?: number }) => {
    const sp = new URLSearchParams()
    if (params?.search) sp.set('search', params.search)
    if (params?.category) sp.set('category', params.category)
    if (params?.includeInactive) sp.set('includeInactive', 'true')
    if (params?.organizationId) sp.set('organizationId', params.organizationId)
    if (params?.page) sp.set('page', String(params.page))
    if (params?.limit) sp.set('limit', String(params.limit))
    const res = await authFetch(`${API_BASE}/ingredients?${sp}`)
    if (!res.ok) throw new Error('Failed to fetch ingredients')
    return res.json() as Promise<{ products: IngredientListItem[]; pagination: { page: number; limit: number; total: number; pages: number } }>
  },
  get: async (id: string) => {
    const res = await authFetch(`${API_BASE}/ingredients/${id}`)
    if (!res.ok) throw new Error('Failed to fetch ingredient')
    return res.json() as Promise<IngredientDetail>
  },
  units: async () => {
    const res = await authFetch(`${API_BASE}/ingredients/units`)
    if (!res.ok) throw new Error('Failed to fetch units')
    return res.json() as Promise<UnitOption[]>
  },
  create: async (data: {
    name: string
    description?: string | null
    category: string
    sku?: string | null
    unit: string
    barcode?: string | null
    tax_type?: string | null
    upc?: string | null
    package_variants?: Array<{ barcode?: string; size?: string; price?: number }> | null
    unit_equivalency?: { base_quantity?: number; base_unit?: string; equivalent_quantity?: number; equivalent_unit?: string } | null
    nutritional_info?: { calories?: number; protein?: number; carbs?: number; fat?: number; fiber?: number; sodium?: number } | null
    pack_size?: number | null
    cost_per_pack?: number | null
    pack_unit?: string | null
    preferred_unit?: string | null
    preferred_supplier_id?: string | null
    organization_id?: string | null
  }) => {
    const res = await authFetch(`${API_BASE}/ingredients`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        description: data.description ?? null,
        category: data.category,
        sku: data.sku ?? null,
        base_unit: data.unit,
        barcode: data.barcode ?? null,
        tax_type: data.tax_type ?? null,
        upc: data.upc ?? null,
        package_variants: data.package_variants ?? null,
        unit_conversions: data.unit_equivalency?.equivalent_quantity ? [{
          from_unit: data.unit_equivalency.base_unit || data.unit,
          to_unit: data.unit_equivalency.equivalent_unit,
          factor: (data.unit_equivalency.equivalent_quantity || 0) / (data.unit_equivalency.base_quantity || 1),
          organization_id: data.organization_id,
        }] : [],
        nutritional_info: data.nutritional_info ?? null,
        pack_size: data.pack_size ?? null,
        cost_per_pack: data.cost_per_pack ?? null,
        pack_unit: data.pack_unit ?? null,
        preferred_unit: data.preferred_unit ?? null,
        organization_id: data.organization_id,
        barcodes: data.barcode ? [{
          barcode: data.barcode,
          format: 'UPC_A',
          type: 'PRIMARY',
          organization_id: data.organization_id,
        }] : [],
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to create ingredient')
    }
    return res.json() as Promise<IngredientDetail>
  },
  update: async (id: string, data: {
    name?: string
    description?: string | null
    category?: string
    sku?: string | null
    unit?: string
    isActive?: boolean
    barcode?: string | null
    tax_type?: string | null
    upc?: string | null
    package_variants?: Array<{ barcode?: string; size?: string; price?: number }> | null
    unit_equivalency?: { base_quantity?: number; base_unit?: string; equivalent_quantity?: number; equivalent_unit?: string } | null
    nutritional_info?: { calories?: number; protein?: number; carbs?: number; fat?: number; fiber?: number; sodium?: number } | null
    pack_size?: number | null
    cost_per_pack?: number | null
    pack_unit?: string | null
    preferred_unit?: string | null
    preferred_supplier_id?: string | null
  }) => {
    const res = await authFetch(`${API_BASE}/ingredients/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        description: data.description,
        category: data.category,
        sku: data.sku,
        base_unit: data.unit,
        is_active: data.isActive,
        barcode: data.barcode,
        tax_type: data.tax_type,
        upc: data.upc,
        package_variants: data.package_variants,
        unit_equivalency: data.unit_equivalency,
        nutritional_info: data.nutritional_info,
        pack_size: data.pack_size,
        cost_per_pack: data.cost_per_pack,
        pack_unit: data.pack_unit,
        preferred_unit: data.preferred_unit,
        preferred_supplier_id: data.preferred_supplier_id,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to update ingredient')
    }
    return res.json() as Promise<IngredientDetail>
  },
  delete: async (id: string) => {
    const res = await authFetch(`${API_BASE}/ingredients/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete ingredient')
  },
  exportCatalogue: async (includeInactive = false): Promise<Blob> => {
    const res = await authFetch(`${API_BASE}/ingredients/export/catalogue?includeInactive=${includeInactive}`)
    if (!res.ok) throw new Error('Failed to export catalogue')
    return res.blob()
  },
  importCatalogue: async (file: File): Promise<{ created: number; updated: number; errors: Array<{ row: number; name: string; error: string }>; message: string }> => {
    const form = new FormData()
    form.append('file', file)
    const res = await authFetch(`${API_BASE}/ingredients/import/catalogue`, {
      method: 'POST',
      body: form,
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.detail || data.message || 'Import failed')
    return data
  },
}

export interface RecipeIngredientItem {
  productId: string
  quantity: number
  unit: string
  notes?: string | null
}

export interface RecipeListItem {
  id: string
  name: string
  description: string | null
  organizationId: string
  locationId: string | null
  servings: number
  version: number
  createdAt: string
}

export interface RecipeDetail extends RecipeListItem {
  ingredients: RecipeIngredientItem[]
  instructions: string[]
  prepTime: number | null
  cookTime: number | null
  difficulty: string | null
  tags: string[]
  isShared: boolean
  createdBy: string
  updatedAt: string | null
}

export const recipesApi = {
  list: async (params?: { search?: string; locationId?: string; page?: number; limit?: number }) => {
    const sp = new URLSearchParams()
    if (params?.search) sp.set('search', params.search)
    if (params?.locationId) sp.set('locationId', params.locationId)
    if (params?.page) sp.set('page', String(params.page))
    if (params?.limit) sp.set('limit', String(params.limit))
    const res = await authFetch(`${API_BASE}/recipes?${sp}`)
    if (!res.ok) throw new Error('Failed to fetch recipes')
    return res.json() as Promise<{ recipes: RecipeListItem[]; pagination: { page: number; limit: number; total: number; pages: number } }>
  },
  get: async (id: string) => {
    const res = await authFetch(`${API_BASE}/recipes/${id}`)
    if (!res.ok) throw new Error('Failed to fetch recipe')
    return res.json() as Promise<RecipeDetail>
  },
  copy: async (id: string, options?: { locationId?: string | null }) => {
    const res = await authFetch(`${API_BASE}/recipes/${id}/copy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ location_id: options?.locationId ?? null }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to copy recipe')
    }
    return res.json() as Promise<RecipeDetail>
  },
  create: async (data: {
    organizationId?: string | null
    name: string
    description?: string | null
    locationId?: string | null
    ingredients: Array<{ productId: string; quantity: number; unit: string; notes?: string | null }>
    instructions: string[]
    servings?: number
    prepTime?: number | null
    cookTime?: number | null
    difficulty?: string | null
    tags?: string[]
    isShared?: boolean
  }) => {
    const res = await authFetch(`${API_BASE}/recipes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        organization_id: data.organizationId ?? null,
        name: data.name,
        description: data.description ?? null,
        location_id: data.locationId ?? null,
        ingredients: data.ingredients.map((i) => ({ product_id: i.productId, quantity: i.quantity, unit: i.unit, notes: i.notes ?? null })),
        instructions: data.instructions,
        servings: data.servings ?? 1,
        prep_time: data.prepTime ?? null,
        cook_time: data.cookTime ?? null,
        difficulty: data.difficulty ?? null,
        tags: data.tags ?? [],
        is_shared: data.isShared ?? false,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to create recipe')
    }
    return res.json() as Promise<RecipeDetail>
  },
  update: async (
    id: string,
    data: {
      version: number
      name?: string
      description?: string | null
      locationId?: string | null
      ingredients?: Array<{ productId: string; quantity: number; unit: string; notes?: string | null }>
      instructions?: string[]
      servings?: number
      prepTime?: number | null
      cookTime?: number | null
      difficulty?: string | null
      tags?: string[]
      isShared?: boolean
    }
  ) => {
    const body: Record<string, unknown> = {
      version: data.version,
      name: data.name,
      description: data.description,
      location_id: data.locationId,
      instructions: data.instructions,
      servings: data.servings,
      prep_time: data.prepTime,
      cook_time: data.cookTime,
      difficulty: data.difficulty,
      tags: data.tags,
      is_shared: data.isShared,
    }
    if (data.ingredients !== undefined) {
      body.ingredients = data.ingredients.map((i) => ({ product_id: i.productId, quantity: i.quantity, unit: i.unit, notes: i.notes ?? null }))
    }
    const res = await authFetch(`${API_BASE}/recipes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to update recipe')
    }
    return res.json() as Promise<RecipeDetail>
  },
  delete: async (id: string) => {
    const res = await authFetch(`${API_BASE}/recipes/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete recipe')
  },
  importCsv: async (file: File): Promise<{ created: number; errors: Array<{ row: number; name: string; error: string }>; message: string }> => {
    const form = new FormData()
    form.append('file', file)
    const res = await authFetch(`${API_BASE}/recipes/import`, {
      method: 'POST',
      body: form,
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.detail || data.message || 'Import failed')
    return data
  },
}

export interface SupplierListItem {
  id: string
  name: string
  contactPerson: string | null
  email: string | null
  phone: string | null
  organizationId: string
  isActive: boolean
  createdAt: string
}

export interface SupplierAccountItem {
  id: string
  supplierId: string
  locationId: string
  accountNumber: string | null
  creditTerms: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string | null
}

export interface SupplierDetail extends SupplierListItem {
  address: unknown
  notes: string | null
  description: string | null
  logoUri: string | null
  updatedAt: string | null
  accounts: SupplierAccountItem[]
}

export const suppliersApi = {
  list: async (params?: { search?: string; includeInactive?: boolean; page?: number; limit?: number }) => {
    const sp = new URLSearchParams()
    if (params?.search) sp.set('search', params.search)
    if (params?.includeInactive) sp.set('includeInactive', 'true')
    if (params?.page) sp.set('page', String(params.page))
    if (params?.limit) sp.set('limit', String(params.limit))
    const res = await authFetch(`${API_BASE}/suppliers?${sp}`)
    if (!res.ok) throw new Error('Failed to fetch suppliers')
    return res.json() as Promise<{ suppliers: SupplierListItem[]; pagination: { page: number; limit: number; total: number; pages: number } }>
  },
  get: async (id: string) => {
    const res = await authFetch(`${API_BASE}/suppliers/${id}`)
    if (!res.ok) throw new Error('Failed to fetch supplier')
    return res.json() as Promise<SupplierDetail>
  },
  create: async (data: { name: string; contactPerson?: string | null; email?: string | null; phone?: string | null; address?: { country?: string } | null; notes?: string | null; description?: string | null; isActive?: boolean }) => {
    const res = await authFetch(`${API_BASE}/suppliers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        contact_person: data.contactPerson ?? null,
        email: data.email ?? null,
        phone: data.phone ?? null,
        address: data.address ?? null,
        notes: data.notes ?? null,
        description: data.description ?? null,
        is_active: data.isActive ?? true,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to create supplier')
    }
    return res.json() as Promise<SupplierDetail>
  },
  update: async (id: string, data: { name?: string; contactPerson?: string | null; email?: string | null; phone?: string | null; address?: { country?: string } | null; notes?: string | null; description?: string | null; isActive?: boolean }) => {
    const res = await authFetch(`${API_BASE}/suppliers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        contact_person: data.contactPerson,
        email: data.email,
        phone: data.phone,
        address: data.address,
        notes: data.notes,
        description: data.description,
        is_active: data.isActive,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to update supplier')
    }
    return res.json() as Promise<SupplierDetail>
  },
  delete: async (id: string) => {
    const res = await authFetch(`${API_BASE}/suppliers/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete supplier')
  },
  addAccount: async (supplierId: string, data: { locationId: string; accountNumber?: string | null; creditTerms?: string | null; isActive?: boolean }) => {
    const res = await authFetch(`${API_BASE}/suppliers/${supplierId}/accounts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        location_id: data.locationId,
        account_number: data.accountNumber ?? null,
        credit_terms: data.creditTerms ?? null,
        is_active: data.isActive ?? true,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to add account')
    }
    return res.json() as Promise<SupplierAccountItem>
  },
  updateAccount: async (supplierId: string, accountId: string, data: { accountNumber?: string | null; creditTerms?: string | null; isActive?: boolean }) => {
    const res = await authFetch(`${API_BASE}/suppliers/${supplierId}/accounts/${accountId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        account_number: data.accountNumber,
        credit_terms: data.creditTerms,
        is_active: data.isActive,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to update account')
    }
    return res.json() as Promise<SupplierAccountItem>
  },
  deleteAccount: async (supplierId: string, accountId: string) => {
    const res = await authFetch(`${API_BASE}/suppliers/${supplierId}/accounts/${accountId}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete account')
  },
}

export interface OrderLineItem {
  id: string
  orderId: string
  productId: string
  quantity: number
  unitPrice: number
  totalPrice: number
  notes: string | null
}

export interface OrderListItem {
  id: string
  orderNumber: string
  supplierId: string
  locationId: string
  status: string
  totalAmount: number
  organizationId: string
  createdAt: string
}

export interface OrderDetail extends OrderListItem {
  notes: string | null
  requestedBy: string
  approvedBy: string | null
  approvedAt: string | null
  expectedDate: string | null
  updatedAt: string | null
  orderLines: OrderLineItem[]
}

export const ordersApi = {
  list: async (params?: { supplierId?: string; locationId?: string; status?: string; page?: number; limit?: number }) => {
    const sp = new URLSearchParams()
    if (params?.supplierId) sp.set('supplierId', params.supplierId)
    if (params?.locationId) sp.set('locationId', params.locationId)
    if (params?.status) sp.set('status', params.status)
    if (params?.page) sp.set('page', String(params.page))
    if (params?.limit) sp.set('limit', String(params.limit))
    const res = await authFetch(`${API_BASE}/orders?${sp}`)
    if (!res.ok) throw new Error('Failed to fetch orders')
    return res.json() as Promise<{ orders: OrderListItem[]; pagination: { page: number; limit: number; total: number; pages: number } }>
  },
  get: async (id: string) => {
    const res = await authFetch(`${API_BASE}/orders/${id}`)
    if (!res.ok) throw new Error('Failed to fetch order')
    return res.json() as Promise<OrderDetail>
  },
  create: async (data: { supplierId: string; locationId: string; notes?: string | null; expectedDate?: string | null; orderLines: Array<{ productId: string; quantity: number; unitPrice: number; notes?: string | null }> }) => {
    const res = await authFetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplier_id: data.supplierId,
        location_id: data.locationId,
        notes: data.notes ?? null,
        expected_date: data.expectedDate ?? null,
        order_lines: data.orderLines.map((l) => ({ product_id: l.productId, quantity: l.quantity, unit_price: l.unitPrice, notes: l.notes ?? null })),
      }),
    })
    if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.detail || 'Failed to create order') }
    return res.json() as Promise<OrderDetail>
  },
  update: async (id: string, data: { status?: string; notes?: string | null; expectedDate?: string | null; orderLines?: Array<{ productId: string; quantity: number; unitPrice: number; notes?: string | null }> }) => {
    const body: Record<string, unknown> = { status: data.status, notes: data.notes, expected_date: data.expectedDate }
    if (data.orderLines !== undefined) body.order_lines = data.orderLines.map((l) => ({ product_id: l.productId, quantity: l.quantity, unit_price: l.unitPrice, notes: l.notes ?? null }))
    const res = await authFetch(`${API_BASE}/orders/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.detail || 'Failed to update order') }
    return res.json() as Promise<OrderDetail>
  },
  delete: async (id: string) => {
    const res = await authFetch(`${API_BASE}/orders/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete order')
  },
}

export interface DashboardCounts {
  users: number
  ingredients: number
  recipes: number
  suppliers: number
  orders: number
  locations: number
  sites: Array<{ id: string; name: string }>
}

export const dashboardApi = {
  counts: async () => {
    const res = await authFetch(`${API_BASE}/dashboard/counts`)
    if (!res.ok) throw new Error('Failed to fetch dashboard counts')
    return res.json() as Promise<DashboardCounts>
  },
}

export interface ReportTypeItem {
  id: string
  name: string
  description: string
}

export const reportsApi = {
  types: async () => {
    const res = await authFetch(`${API_BASE}/reports/types`)
    if (!res.ok) throw new Error('Failed to fetch report types')
    return res.json() as Promise<{ reportTypes: ReportTypeItem[] }>
  },
  summary: async () => {
    const res = await authFetch(`${API_BASE}/reports/summary`)
    if (!res.ok) throw new Error('Failed to fetch report summary')
    return res.json() as Promise<{ counts: { users: number; ingredients: number; recipes: number; suppliers: number; orders: number } }>
  },
  ordersSummary: async () => {
    const res = await authFetch(`${API_BASE}/reports/orders-summary`)
    if (!res.ok) throw new Error('Failed to fetch orders summary')
    return res.json() as Promise<{ byStatus: Record<string, number>; total: number }>
  },
}

export interface OrganizationSettings {
  id: string
  name: string
  domain: string | null
  isActive: boolean
  logoUrl?: string | null
}

export interface ProfileSettings {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string | null
  organizationId: string
}

export const settingsApi = {
  getOrganization: async () => {
    const res = await authFetch(`${API_BASE}/settings/organization`)
    if (!res.ok) throw new Error('Failed to fetch organization')
    return res.json() as Promise<OrganizationSettings>
  },
  updateOrganization: async (data: { name?: string; domain?: string | null; logoUrl?: string | null }) => {
    const res = await authFetch(`${API_BASE}/settings/organization`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to update organization')
    return res.json() as Promise<OrganizationSettings>
  },
  deleteOrganization: async () => {
    const res = await authFetch(`${API_BASE}/settings/organization`, { method: 'DELETE' })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(typeof err.detail === 'string' ? err.detail : 'Failed to delete organization')
    }
  },
  getProfile: async () => {
    const res = await authFetch(`${API_BASE}/settings/profile`)
    if (!res.ok) throw new Error('Failed to fetch profile')
    return res.json() as Promise<ProfileSettings>
  },
  updateProfile: async (data: { firstName?: string; lastName?: string; phone?: string | null }) => {
    const res = await authFetch(`${API_BASE}/settings/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Failed to update profile')
    return res.json() as Promise<ProfileSettings>
  },
}

export interface ShoppingListListItem {
  id: string
  name: string
  organizationId: string
  locationId: string | null
  createdBy: string
  createdAt: string
  updatedAt: string | null
}

export interface ShoppingListItemItem {
  id: string
  shoppingListId: string
  productId: string
  productName?: string
  supplierId?: string | null
  supplierName?: string
  quantity: number
  unit: string
  notes: string | null
  checked: boolean
  sortOrder: number
  createdAt: string
}

export interface ShoppingListSupplierGroup {
  supplierId: string | null
  supplierName: string
  itemCount: number
  items: ShoppingListItemItem[]
}

export interface ShoppingListDetail extends ShoppingListListItem {
  items: ShoppingListItemItem[]
  supplierGroups?: ShoppingListSupplierGroup[]
}

export const shoppingListsApi = {
  list: async (params?: { page?: number; limit?: number }) => {
    const sp = new URLSearchParams()
    if (params?.page) sp.set('page', String(params.page))
    if (params?.limit) sp.set('limit', String(params.limit))
    const res = await authFetch(`${API_BASE}/shopping-lists?${sp}`)
    if (!res.ok) throw new Error('Failed to fetch shopping lists')
    return res.json() as Promise<{
      shoppingLists: ShoppingListListItem[]
      pagination: { page: number; limit: number; total: number; pages: number }
    }>
  },
  get: async (id: string) => {
    const res = await authFetch(`${API_BASE}/shopping-lists/${id}`)
    if (!res.ok) throw new Error('Failed to fetch shopping list')
    return res.json() as Promise<ShoppingListDetail>
  },
  create: async (data: { name: string; locationId?: string | null }) => {
    const res = await authFetch(`${API_BASE}/shopping-lists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: data.name, location_id: data.locationId ?? null }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to create shopping list')
    }
    return res.json() as Promise<ShoppingListDetail>
  },
  update: async (id: string, data: { name?: string; locationId?: string | null }) => {
    const res = await authFetch(`${API_BASE}/shopping-lists/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: data.name, location_id: data.locationId ?? null }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to update shopping list')
    }
    return res.json() as Promise<ShoppingListDetail>
  },
  delete: async (id: string) => {
    const res = await authFetch(`${API_BASE}/shopping-lists/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete shopping list')
  },
  listItems: async (listId: string) => {
    const res = await authFetch(`${API_BASE}/shopping-lists/${listId}/items`)
    if (!res.ok) throw new Error('Failed to fetch items')
    return res.json() as Promise<{ items: ShoppingListItemItem[] }>
  },
  addItem: async (listId: string, data: { productId: string; quantity: number; unit: string; notes?: string | null }) => {
    const res = await authFetch(`${API_BASE}/shopping-lists/${listId}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        product_id: data.productId,
        quantity: data.quantity,
        unit: data.unit,
        notes: data.notes ?? null,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to add item')
    }
    return res.json() as Promise<ShoppingListItemItem>
  },
  updateItem: async (listId: string, itemId: string, data: { quantity?: number; unit?: string; notes?: string | null; checked?: boolean; sortOrder?: number }) => {
    const res = await authFetch(`${API_BASE}/shopping-lists/${listId}/items/${itemId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quantity: data.quantity,
        unit: data.unit,
        notes: data.notes,
        checked: data.checked,
        sort_order: data.sortOrder,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || 'Failed to update item')
    }
    return res.json() as Promise<ShoppingListItemItem>
  },
  deleteItem: async (listId: string, itemId: string) => {
    const res = await authFetch(`${API_BASE}/shopping-lists/${listId}/items/${itemId}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete item')
  },
  checkItem: async (listId: string, itemId: string, checked: boolean) => {
    const res = await authFetch(`${API_BASE}/shopping-lists/${listId}/items/${itemId}/check?checked=${checked}`, {
      method: 'PATCH',
    })
    if (!res.ok) throw new Error('Failed to update check state')
    return res.json() as Promise<ShoppingListItemItem>
  },
}