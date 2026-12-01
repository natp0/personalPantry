import { QUANTITY_UNITS, type QuantityUnit } from '../quantity'

const fieldClass =
  'mt-1 w-full rounded-xl border border-pantry-line bg-pantry-card px-3 py-2 text-sm text-pantry-ink'

export function QuantityFields({
  quantity,
  unit,
  onQuantity,
  onUnit,
}: {
  quantity: string
  unit: QuantityUnit
  onQuantity: (value: string) => void
  onUnit: (value: QuantityUnit) => void
}) {
  return (
    <div className="grid grid-cols-[1fr_7.5rem] gap-3">
      <label className="block text-sm font-semibold">
        Quantity
        <input
          className={fieldClass}
          inputMode={unit === 'count' ? 'numeric' : 'decimal'}
          value={quantity}
          onChange={(event) => onQuantity(event.target.value)}
        />
      </label>
      <label className="block text-sm font-semibold">
        Measure
        <select
          className={fieldClass}
          value={unit}
          onChange={(event) => onUnit(event.target.value as QuantityUnit)}
        >
          {QUANTITY_UNITS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
