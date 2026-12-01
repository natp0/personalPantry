import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { getStaffToken, loginHousehold } from '../api'

const fieldClass =
  'mt-1 w-full rounded-xl border border-pantry-line bg-pantry-card px-3 py-2 text-sm text-pantry-ink'

export function LoginPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (getStaffToken()) {
    return <Navigate to="/" replace />
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await loginHousehold(username.trim(), password)
      navigate('/')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not sign in.')
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-md space-y-4">
      <div>
        <h2 className="section-title text-3xl">Sign in</h2>
        <p className="mt-1 text-pantry-muted">
          Use your household account to see inventory, scan photos, and open
          Admin.
        </p>
      </div>
      <form
        onSubmit={(event) => {
          void onSubmit(event)
        }}
        className="space-y-4 rounded-2xl border border-pantry-line bg-pantry-card p-5 shadow-sm"
      >
        <label className="block text-sm font-semibold">
          Username
          <input
            className={fieldClass}
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />
        </label>
        <label className="block text-sm font-semibold">
          Password
          <input
            type="password"
            className={fieldClass}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {error ? (
          <p className="rounded-xl border border-pantry-warn-line bg-pantry-warn px-4 py-3 text-sm text-pantry-warn-ink">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-pantry-leaf px-3 py-2 text-sm font-semibold text-white hover:bg-pantry-leaf-dark disabled:cursor-default disabled:bg-pantry-disabled"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </section>
  )
}
