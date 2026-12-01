export const QUANTITY_UNITS = [
  { value: 'count', label: 'Count' },
  { value: 'oz', label: 'oz' },
  { value: 'lb', label: 'lb' },
  { value: 'g', label: 'g' },
  { value: 'kg', label: 'kg' },
] as const

export type QuantityUnit = (typeof QUANTITY_UNITS)[number]['value']

export function formatQuantity(quantity: number, unit: QuantityUnit) {
  const amount = Number.isInteger(quantity) ? String(quantity) : String(quantity)
  return unit === 'count' ? amount : `${amount} ${unit}`
}

export function quantityIsValid(value: string, unit: QuantityUnit) {
  const trimmed = value.trim()
  if (unit === 'count') {
    return /^\d+$/.test(trimmed)
  }
  return /^(?:\d+|\d+\.\d{1,2})$/.test(trimmed)
}
