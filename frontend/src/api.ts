import type {
  CatalogItem,
  Category,
  IntakeSuggestion,
  QuantityUnit,
  SavedIntakeItem,
  StaffCatalogItem,
  StorageLocation,
} from './types'

const STAFF_TOKEN_KEY = 'mypantry-household-token'

export class StaffAuthError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'StaffAuthError'
  }
}

export function getStaffToken() {
  return sessionStorage.getItem(STAFF_TOKEN_KEY)
}

export function clearStaffToken() {
  sessionStorage.removeItem(STAFF_TOKEN_KEY)
}

export async function loginHousehold(username: string, password: string) {
  const response = await fetch('/api/auth/session/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ username, password }),
  })
  if (!response.ok) {
    throw new Error(await readError(response))
  }
  const body = (await response.json()) as { token: string; username: string }
  sessionStorage.setItem(STAFF_TOKEN_KEY, body.token)
  return body
}

export async function logoutHousehold() {
  const token = getStaffToken()
  if (token) {
    await fetch('/api/auth/logout/', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { Authorization: `Token ${token}` },
    }).catch(() => undefined)
  }
  clearStaffToken()
}

export function getCategories() {
  return staffJson<Category[]>('/api/categories/')
}

export function getLocations() {
  return staffJson<StorageLocation[]>('/api/locations/')
}

export function getItems(filters?: { category?: string; location?: string }) {
  const params = new URLSearchParams()
  if (filters?.category) {
    params.set('category', filters.category)
  }
  if (filters?.location) {
    params.set('location', filters.location)
  }
  const query = params.toString()
  return staffJson<CatalogItem[]>(`/api/items/${query ? `?${query}` : ''}`)
}

export async function identifyShelf(file: File, locationId: number) {
  const form = new FormData()
  form.append('image', file)
  form.append('location_id', String(locationId))
  const response = await staffFetch('/api/intake/', { method: 'POST', body: form })
  if (response.status === 401) {
    throw new StaffAuthError(await readError(response))
  }
  if (!response.ok) {
    throw new Error(await readError(response))
  }
  return response.json() as Promise<{
    id: number
    suggestions: IntakeSuggestion[]
    detail?: string
  }>
}

export async function confirmIntake(
  captureId: number,
  items: Array<{
    action: 'update' | 'create'
    item_id?: number
    name: string
    category_id: number
    location_id: number
    quantity: number
    quantity_unit: QuantityUnit
    description: string
    box_2d: [number, number, number, number]
  }>,
) {
  return staffJson<{ saved: SavedIntakeItem[] }>(`/api/intake/${captureId}/confirm/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  })
}

export function getStaffItems() {
  return staffJson<StaffCatalogItem[]>('/api/staff/items/')
}

export async function updateStaffItem(
  itemId: number,
  item: {
    name: string
    category_id: number
    location_id: number
    quantity: number
    quantity_unit: QuantityUnit
    description: string
    is_active: boolean
  },
  photo?: {
    file?: File
    box: [number, number, number, number]
  },
) {
  return staffJson<StaffCatalogItem>(`/api/staff/items/${itemId}/`, {
    method: 'PATCH',
    ...(photo
      ? { body: staffItemForm(item, photo) }
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
        }),
  })
}

function staffItemForm(
  item: {
    name: string
    category_id: number
    location_id: number
    quantity: number
    quantity_unit: QuantityUnit
    description: string
    is_active: boolean
  },
  photo: {
    file?: File
    box: [number, number, number, number]
  },
) {
  const form = new FormData()
  form.append('name', item.name)
  form.append('category_id', String(item.category_id))
  form.append('location_id', String(item.location_id))
  form.append('quantity', String(item.quantity))
  form.append('quantity_unit', item.quantity_unit)
  form.append('description', item.description)
  form.append('is_active', item.is_active ? 'true' : 'false')
  form.append('box_2d', JSON.stringify(photo.box))
  if (photo.file) {
    form.append('image', photo.file)
  }
  return form
}

async function staffFetch(path: string, options: RequestInit) {
  const headers = new Headers(options.headers)
  const token = getStaffToken()
  if (token) {
    headers.set('Authorization', `Token ${token}`)
  }
  const response = await fetch(path, { ...options, headers, credentials: 'same-origin' })
  if (response.status === 401) {
    clearStaffToken()
  }
  return response
}

async function staffJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await staffFetch(path, options)
  if (response.status === 401) {
    throw new StaffAuthError(await readError(response))
  }
  if (!response.ok) {
    throw new Error(await readError(response))
  }
  if (response.status === 204) {
    return undefined as T
  }
  return response.json() as Promise<T>
}

async function readError(response: Response) {
  try {
    const body = (await response.json()) as { detail?: unknown }
    if (typeof body.detail === 'string' && body.detail) {
      return body.detail
    }
  } catch {
    // The response was not JSON.
  }
  return `Request failed (${response.status})`
}
