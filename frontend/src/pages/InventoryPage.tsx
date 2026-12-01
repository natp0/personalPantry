import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

import { getCategories, getItems, getLocations, StaffAuthError } from '../api'
import { ItemCard } from '../components/ItemCard'
import type { CatalogItem, Category, StorageLocation } from '../types'

export function InventoryPage() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState<Category[]>([])
  const [locations, setLocations] = useState<StorageLocation[]>([])
  const [items, setItems] = useState<CatalogItem[]>([])
  const [categorySlug, setCategorySlug] = useState('all')
  const [locationSlug, setLocationSlug] = useState('all')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.all([getCategories(), getLocations()])
      .then(([categoryData, locationData]) => {
        if (!cancelled) {
          setCategories(categoryData)
          setLocations(locationData)
        }
      })
      .catch((caught) => {
        if (cancelled) {
          return
        }
        if (caught instanceof StaffAuthError) {
          navigate('/login')
        }
      })
    return () => {
      cancelled = true
    }
  }, [navigate])

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const itemData = await getItems({
          category: categorySlug === 'all' ? undefined : categorySlug,
          location: locationSlug === 'all' ? undefined : locationSlug,
        })
        if (!cancelled) {
          setItems(itemData)
        }
      } catch (caught) {
        if (cancelled) {
          return
        }
        if (caught instanceof StaffAuthError) {
          navigate('/login')
          return
        }
        setError('Could not load the inventory. Start the Django server on port 8000 and refresh.')
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [categorySlug, locationSlug, navigate])

  const emptyLabel =
    categorySlug === 'all' && locationSlug === 'all'
      ? 'Nothing is stored yet'
      : 'Nothing matches these filters'

  return (
    <section className="space-y-6">
      <div>
        <h2 className="section-title text-3xl">Household inventory</h2>
        <p className="mt-1 max-w-2xl text-pantry-muted">
          See what you have, where it is, and how many are left. Scan a photo
          when you bring more home.
        </p>
      </div>

      <FilterRow label="Category">
        <FilterTab
          label="All"
          active={categorySlug === 'all'}
          onClick={() => setCategorySlug('all')}
        />
        {categories.map((category) => (
          <FilterTab
            key={category.id}
            label={category.name}
            active={categorySlug === category.slug}
            onClick={() => setCategorySlug(category.slug)}
          />
        ))}
      </FilterRow>

      <FilterRow label="Place">
        <FilterTab
          label="All"
          active={locationSlug === 'all'}
          onClick={() => setLocationSlug('all')}
        />
        {locations.map((location) => (
          <FilterTab
            key={location.id}
            label={location.name}
            active={locationSlug === location.slug}
            onClick={() => setLocationSlug(location.slug)}
          />
        ))}
      </FilterRow>

      {error ? (
        <p className="rounded-xl border border-pantry-warn-line bg-pantry-warn px-4 py-3 text-pantry-warn-ink">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-pantry-muted">Loading inventory…</p>
      ) : items.length === 0 && !error ? (
        <div className="rounded-2xl border border-dashed border-pantry-line bg-pantry-card px-6 py-12 text-center">
          <p className="font-semibold">{emptyLabel}</p>
          <p className="mt-1 text-sm text-pantry-muted">
            Scan a photo or add items in Admin.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </section>
  )
}

function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-pantry-muted">{label}</p>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1.5">{children}</div>
    </div>
  )
}

function FilterTab({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${
        active
          ? 'border-transparent bg-pantry-coral text-white'
          : 'border-pantry-line bg-pantry-card text-pantry-ink hover:bg-pantry-sand'
      }`}
    >
      {label}
    </button>
  )
}
