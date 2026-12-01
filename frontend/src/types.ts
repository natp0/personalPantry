export type Category = {
  id: number
  name: string
  slug: string
  sort_order: number
}

export type StorageLocation = {
  id: number
  name: string
  slug: string
  sort_order: number
}

export type QuantityUnit = 'count' | 'oz' | 'lb' | 'g' | 'kg'

export type CatalogItem = {
  id: number
  name: string
  category: Category
  location: StorageLocation
  quantity: number
  quantity_unit: QuantityUnit
  image_url: string | null
  description: string
  updated_at: string
}

export type StaffCatalogItem = CatalogItem & {
  is_active: boolean
  source_image_url: string | null
  crop_box: [number, number, number, number] | null
}

export type IntakeAction = 'update' | 'create'

export type DetectedProduct = {
  name: string
  category_id: number | null
  description: string
  quantity: number
  quantity_unit: QuantityUnit
}

export type IntakeMatch = {
  id: number
  name: string
  category_id: number
  location_id: number
  quantity: number
  quantity_unit: QuantityUnit
  description: string
}

export type IntakeSuggestion = {
  index: number
  preview_url: string
  box_2d: [number, number, number, number]
  detected: DetectedProduct
  location_id: number | null
  match: IntakeMatch | null
  action: IntakeAction
}

export type IntakeDraft = IntakeSuggestion & {
  name: string
  categoryId: number | ''
  locationId: number | ''
  quantity: string
  quantityUnit: QuantityUnit
  description: string
}

export type SavedIntakeItem = {
  id: number
  name: string
  action: IntakeAction
}
