import {
  useCallback,
  useEffect,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react'
import { Link, Navigate } from 'react-router-dom'

import {
  StaffAuthError,
  confirmIntake,
  getCategories,
  getLocations,
  getStaffToken,
  identifyShelf,
} from '../api'
import { CatalogEditor } from '../components/CatalogEditor'
import { QuantityFields } from '../components/QuantityFields'
import { quantityIsValid, type QuantityUnit } from '../quantity'
import type {
  Category,
  IntakeDraft,
  IntakeSuggestion,
  SavedIntakeItem,
  StorageLocation,
} from '../types'

const fieldClass =
  'mt-1 w-full rounded-xl border border-pantry-line bg-pantry-card px-3 py-2 text-sm text-pantry-ink'

export function ScanPage() {
  const [authed, setAuthed] = useState(() => Boolean(getStaffToken()))
  const [categories, setCategories] = useState<Category[]>([])
  const [locations, setLocations] = useState<StorageLocation[]>([])
  const [setupError, setSetupError] = useState<string | null>(null)
  const [captureId, setCaptureId] = useState<number | null>(null)
  const [drafts, setDrafts] = useState<IntakeDraft[]>([])
  const [saved, setSaved] = useState<SavedIntakeItem[] | null>(null)
  const [catalogVersion, setCatalogVersion] = useState(0)

  useEffect(() => {
    if (!authed) {
      return
    }
    let cancelled = false
    Promise.all([getCategories(), getLocations()])
      .then(([categoryData, locationData]) => {
        if (!cancelled) {
          setCategories(categoryData)
          setLocations(locationData)
          setSetupError(null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSetupError('Could not load categories and places. Start Django on port 8000 and refresh.')
        }
      })
    return () => {
      cancelled = true
    }
  }, [authed])

  const handleUnauthorized = useCallback(() => {
    setAuthed(false)
    setCaptureId(null)
    setDrafts([])
  }, [])

  if (!authed) {
    return <Navigate to="/login" replace />
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="section-title text-3xl">Scan a photo</h2>
        <p className="mt-1 max-w-2xl text-pantry-muted">
          Photograph a shelf, freezer, bathroom, or garage. Confirm the name,
          quantity, and place before anything is saved.
        </p>
      </div>

      {setupError ? <ErrorBanner message={setupError} /> : null}

      {saved ? (
        <SavedPanel
          saved={saved}
          onAnother={() => {
            setSaved(null)
            setCaptureId(null)
            setDrafts([])
          }}
        />
      ) : captureId === null ? (
        <PhotoStep
          locations={locations}
          onUnauthorized={handleUnauthorized}
          onIdentified={(id, suggestions) => {
            setCaptureId(id)
            setDrafts(suggestions.map(fieldsFor))
          }}
        />
      ) : (
        <ReviewStep
          categories={categories}
          locations={locations}
          drafts={drafts}
          setDrafts={setDrafts}
          onUnauthorized={handleUnauthorized}
          onBack={() => {
            setCaptureId(null)
            setDrafts([])
          }}
          onSaved={(items) => {
            setSaved(items)
            setCatalogVersion((version) => version + 1)
          }}
          captureId={captureId}
        />
      )}

      {captureId === null ? (
        <CatalogEditor
          categories={categories}
          locations={locations}
          refreshKey={catalogVersion}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}
    </section>
  )
}

function PhotoStep({
  locations,
  onIdentified,
  onUnauthorized,
}: {
  locations: StorageLocation[]
  onIdentified: (id: number, suggestions: IntakeSuggestion[]) => void
  onUnauthorized: () => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [locationId, setLocationId] = useState<number | ''>('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [identifying, setIdentifying] = useState(false)

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  async function identify() {
    if (!file || locationId === '') {
      return
    }
    setIdentifying(true)
    setError(null)
    try {
      const result = await identifyShelf(file, locationId)
      if (result.suggestions.length === 0) {
        setError(
          result.detail ??
            'No products were found in that photo. Try a closer or brighter picture.',
        )
        return
      }
      onIdentified(result.id, result.suggestions)
    } catch (caught) {
      if (caught instanceof StaffAuthError) {
        onUnauthorized()
        return
      }
      setError(caught instanceof Error ? caught.message : 'Could not identify that photo.')
    } finally {
      setIdentifying(false)
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-pantry-line bg-pantry-card p-5 shadow-sm">
      <label className="block text-sm font-semibold">
        Where is this?
        <select
          className={fieldClass}
          value={locationId === '' ? '' : String(locationId)}
          onChange={(event) => {
            const value = event.target.value
            setLocationId(value === '' ? '' : Number(value))
          }}
        >
          <option value="">Choose a place</option>
          {locations.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold">
        Photo
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="mt-1 block w-full text-sm text-pantry-muted file:mr-3 file:rounded-full file:border-0 file:bg-pantry-leaf/10 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-pantry-leaf"
          onChange={(event) => {
            const next = event.target.files?.[0] ?? null
            setFile(next)
            setError(null)
            setPreviewUrl(next ? URL.createObjectURL(next) : null)
          }}
        />
      </label>
      <p className="text-sm text-pantry-muted">
        On a phone this opens the camera. Each product is cropped into its own
        photo after you confirm the details. You can change the place for any
        item before saving.
      </p>
      {previewUrl ? (
        <img
          src={previewUrl}
          alt="Selected storage"
          className="max-h-80 w-full rounded-xl object-contain bg-pantry-sand"
        />
      ) : null}
      {error ? <ErrorBanner message={error} /> : null}
      <button
        type="button"
        disabled={!file || locationId === '' || identifying}
        onClick={() => {
          void identify()
        }}
        className="rounded-xl bg-pantry-leaf px-4 py-2 text-sm font-semibold text-white hover:bg-pantry-leaf-dark disabled:cursor-default disabled:bg-pantry-disabled"
      >
        {identifying ? 'Looking at the photo…' : 'Identify products'}
      </button>
    </div>
  )
}

function ReviewStep({
  captureId,
  categories,
  locations,
  drafts,
  setDrafts,
  onBack,
  onSaved,
  onUnauthorized,
}: {
  captureId: number
  categories: Category[]
  locations: StorageLocation[]
  drafts: IntakeDraft[]
  setDrafts: Dispatch<SetStateAction<IntakeDraft[]>>
  onBack: () => void
  onSaved: (items: SavedIntakeItem[]) => void
  onUnauthorized: () => void
}) {
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function patch(index: number, changes: Partial<IntakeDraft>) {
    setDrafts((current) =>
      current.map((draft) => (draft.index === index ? { ...draft, ...changes } : draft)),
    )
  }

  function changeAction(index: number, action: 'update' | 'create') {
    setDrafts((current) =>
      current.map((draft) =>
        draft.index === index ? fieldsFor({ ...draft, action }) : draft,
      ),
    )
  }

  async function save() {
    const problem = validateDrafts(drafts)
    if (problem) {
      setError(problem)
      return
    }
    setSaving(true)
    setError(null)
    try {
      const result = await confirmIntake(
        captureId,
        drafts.map((draft) => ({
          action: draft.action,
          item_id: draft.action === 'update' ? draft.match?.id : undefined,
          name: draft.name.trim(),
          category_id: Number(draft.categoryId),
          location_id: Number(draft.locationId),
          quantity: Number(draft.quantity),
          quantity_unit: draft.quantityUnit,
          description: draft.description.trim(),
          box_2d: draft.box_2d,
        })),
      )
      onSaved(result.saved)
    } catch (caught) {
      if (caught instanceof StaffAuthError) {
        onUnauthorized()
        return
      }
      setError(caught instanceof Error ? caught.message : 'Could not save these items.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-pantry-muted">
          {drafts.length} {drafts.length === 1 ? 'product' : 'products'} found.
          Remove any crop that is wrong.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="text-sm font-semibold text-pantry-muted hover:text-pantry-ink"
        >
          Use a different photo
        </button>
      </div>
      {drafts.map((draft) => (
        <ReviewCard
          key={draft.index}
          draft={draft}
          categories={categories}
          locations={locations}
          updateTaken={drafts.some(
            (other) =>
              other.index !== draft.index &&
              other.action === 'update' &&
              draft.match !== null &&
              other.match?.id === draft.match.id,
          )}
          onPatch={(changes) => patch(draft.index, changes)}
          onAction={(action) => changeAction(draft.index, action)}
          onRemove={() => {
            setDrafts((current) => current.filter((item) => item.index !== draft.index))
          }}
        />
      ))}
      {error ? <ErrorBanner message={error} /> : null}
      <button
        type="button"
        disabled={saving || drafts.length === 0}
        onClick={() => {
          void save()
        }}
        className="rounded-xl bg-pantry-leaf px-4 py-2 text-sm font-semibold text-white hover:bg-pantry-leaf-dark disabled:cursor-default disabled:bg-pantry-disabled"
      >
        {saving ? 'Saving…' : 'Save to inventory'}
      </button>
    </div>
  )
}

function ReviewCard({
  draft,
  categories,
  locations,
  updateTaken,
  onPatch,
  onAction,
  onRemove,
}: {
  draft: IntakeDraft
  categories: Category[]
  locations: StorageLocation[]
  updateTaken: boolean
  onPatch: (changes: Partial<IntakeDraft>) => void
  onAction: (action: 'update' | 'create') => void
  onRemove: () => void
}) {
  const categoryName = categories.find(
    (category) => category.id === draft.detected.category_id,
  )?.name
  const photoPlace = locations.find((location) => location.id === draft.location_id)

  return (
    <article className="grid gap-4 rounded-2xl border border-pantry-line bg-pantry-card p-4 shadow-sm sm:grid-cols-[180px_1fr]">
      <img
        src={draft.preview_url}
        alt=""
        className="aspect-square w-full rounded-xl bg-pantry-sand object-cover"
      />
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-pantry-muted">Detected as {draft.detected.name}</p>
          <button
            type="button"
            onClick={onRemove}
            className="text-sm font-semibold text-pantry-muted hover:text-pantry-coral"
          >
            Remove
          </button>
        </div>

        {draft.match ? (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">What should happen to this crop?</legend>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="radio"
                name={`action-${draft.index}`}
                className="mt-1 accent-pantry-leaf"
                checked={draft.action === 'update'}
                disabled={updateTaken}
                onChange={() => onAction('update')}
              />
              <span>Update existing: {draft.match.name}</span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="radio"
                name={`action-${draft.index}`}
                className="mt-1 accent-pantry-leaf"
                checked={draft.action === 'create'}
                onChange={() => onAction('create')}
              />
              <span>Add as a new item</span>
            </label>
            {updateTaken ? (
              <p className="text-sm text-pantry-muted">
                Another product in this photo is already updating {draft.match.name}.
              </p>
            ) : (
              <p className="text-sm text-pantry-muted">
                Update replaces the current quantity and place. Add as new keeps
                the existing item and saves this crop separately.
              </p>
            )}
          </fieldset>
        ) : (
          <p className="text-sm text-pantry-muted">This will be added as a new item.</p>
        )}

        <label className="block text-sm font-semibold">
          Name
          <input
            className={fieldClass}
            value={draft.name}
            onChange={(event) => onPatch({ name: event.target.value })}
          />
        </label>
        {draft.action === 'update' && draft.detected.name !== draft.name ? (
          <SuggestionButton
            label={`Use suggested name: ${draft.detected.name}`}
            onClick={() => onPatch({ name: draft.detected.name })}
          />
        ) : null}

        <label className="block text-sm font-semibold">
          Category
          <select
            className={fieldClass}
            value={draft.categoryId === '' ? '' : String(draft.categoryId)}
            onChange={(event) => {
              const value = event.target.value
              onPatch({ categoryId: value === '' ? '' : Number(value) })
            }}
          >
            <option value="">Choose a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        {draft.action === 'update' &&
        draft.detected.category_id &&
        draft.detected.category_id !== draft.categoryId &&
        categoryName ? (
          <SuggestionButton
            label={`Use suggested category: ${categoryName}`}
            onClick={() => onPatch({ categoryId: draft.detected.category_id ?? '' })}
          />
        ) : null}

        <label className="block text-sm font-semibold">
          Place
          <select
            className={fieldClass}
            value={draft.locationId === '' ? '' : String(draft.locationId)}
            onChange={(event) => {
              const value = event.target.value
              onPatch({ locationId: value === '' ? '' : Number(value) })
            }}
          >
            <option value="">Choose a place</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </select>
        </label>
        {photoPlace && draft.location_id !== null && draft.locationId !== draft.location_id ? (
          <SuggestionButton
            label={`Use this photo's place: ${photoPlace.name}`}
            onClick={() => onPatch({ locationId: draft.location_id ?? '' })}
          />
        ) : null}

        <QuantityFields
          quantity={draft.quantity}
          unit={draft.quantityUnit}
          onQuantity={(quantity) => onPatch({ quantity })}
          onUnit={(quantityUnit) => onPatch({ quantityUnit })}
        />
        {draft.action === 'update' &&
        (String(draft.detected.quantity) !== draft.quantity.trim() ||
          draft.detected.quantity_unit !== draft.quantityUnit) ? (
          <SuggestionButton
            label={`Use suggested amount: ${formatSuggested(draft.detected.quantity, draft.detected.quantity_unit)}`}
            onClick={() =>
              onPatch({
                quantity: String(draft.detected.quantity),
                quantityUnit: draft.detected.quantity_unit,
              })
            }
          />
        ) : null}

        <label className="block text-sm font-semibold">
          Description
          <textarea
            className={fieldClass}
            rows={3}
            value={draft.description}
            onChange={(event) => onPatch({ description: event.target.value })}
          />
        </label>
        {draft.action === 'update' &&
        draft.detected.description &&
        draft.detected.description !== draft.description ? (
          <SuggestionButton
            label="Use suggested description"
            onClick={() => onPatch({ description: draft.detected.description })}
          />
        ) : null}
      </div>
    </article>
  )
}

function SavedPanel({
  saved,
  onAnother,
}: {
  saved: SavedIntakeItem[]
  onAnother: () => void
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-pantry-line bg-pantry-card p-5 shadow-sm">
      <h3 className="text-lg font-semibold">
        Saved {saved.length} {saved.length === 1 ? 'item' : 'items'}
      </h3>
      {saved.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-pantry-muted">
          {saved.map((item) => (
            <li key={item.id}>
              {item.name} ({item.action === 'update' ? 'updated' : 'added'})
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-pantry-muted">Nothing from that photo was added.</p>
      )}
      <div className="flex flex-wrap gap-3">
        <Link
          to="/"
          className="rounded-xl bg-pantry-leaf px-4 py-2 text-sm font-semibold text-white hover:bg-pantry-leaf-dark"
        >
          View inventory
        </Link>
        <button
          type="button"
          onClick={onAnother}
          className="rounded-xl px-4 py-2 text-sm font-semibold text-pantry-muted ring-1 ring-pantry-line hover:bg-pantry-sand"
        >
          Identify another photo
        </button>
      </div>
    </div>
  )
}

function SuggestionButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-sm font-semibold text-pantry-leaf hover:text-pantry-leaf-dark"
    >
      {label}
    </button>
  )
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <p className="rounded-xl border border-pantry-warn-line bg-pantry-warn px-4 py-3 text-sm text-pantry-warn-ink">
      {message}
    </p>
  )
}

function fieldsFor(suggestion: IntakeSuggestion): IntakeDraft {
  if (suggestion.action === 'update' && suggestion.match) {
    const match = suggestion.match
    return {
      ...suggestion,
      name: match.name,
      categoryId: match.category_id,
      locationId: match.location_id,
      quantity: String(match.quantity),
      quantityUnit: match.quantity_unit,
      description: match.description,
    }
  }
  return {
    ...suggestion,
    action: 'create',
    name: suggestion.detected.name,
    categoryId: suggestion.detected.category_id ?? '',
    locationId: suggestion.location_id ?? '',
    quantity: String(suggestion.detected.quantity),
    quantityUnit: suggestion.detected.quantity_unit,
    description: suggestion.detected.description,
  }
}

function formatSuggested(quantity: number, unit: QuantityUnit) {
  return unit === 'count' ? String(quantity) : `${quantity} ${unit}`
}

function validateDrafts(drafts: IntakeDraft[]) {
  for (const draft of drafts) {
    const label = draft.name.trim()
    if (!label) {
      return 'Every item needs a name.'
    }
    if (draft.categoryId === '') {
      return `${label} needs a category.`
    }
    if (draft.locationId === '') {
      return `${label} needs a place.`
    }
    if (!quantityIsValid(draft.quantity, draft.quantityUnit)) {
      return draft.quantityUnit === 'count'
        ? `${label} needs a whole number.`
        : `${label} needs a weight such as 2.5.`
    }
    if (draft.action === 'update' && !draft.match) {
      return `${label} is not matched to an inventory item. Add it as new instead.`
    }
  }
  return null
}
