import type { CatalogItem } from '../types'
import { formatQuantity } from '../quantity'

export function ItemCard({ item }: { item: CatalogItem }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-pantry-line bg-pantry-card shadow-sm">
      <div className="aspect-[4/3] bg-pantry-sand">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-pantry-muted">
            No photo yet
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-pantry-ink">{item.name}</h2>
            <p className="text-sm text-pantry-muted">
              {item.category.name} · {item.location.name}
            </p>
          </div>
          <p className="shrink-0 rounded-lg bg-pantry-leaf/10 px-2 py-1 text-sm font-semibold text-pantry-leaf">
            {formatQuantity(item.quantity, item.quantity_unit)}
          </p>
        </div>
        {item.description ? (
          <p className="text-sm leading-relaxed text-pantry-muted">{item.description}</p>
        ) : null}
      </div>
    </article>
  )
}
