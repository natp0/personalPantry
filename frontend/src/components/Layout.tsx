import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'

import { getStaffToken, logoutHousehold } from '../api'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-4 py-2 text-sm font-semibold ${
    isActive
      ? 'bg-pantry-card text-pantry-leaf shadow-sm'
      : 'text-white/90 hover:bg-white/10'
  }`

export function Layout() {
  const navigate = useNavigate()
  useLocation()
  const signedIn = Boolean(getStaffToken())

  async function logout() {
    await logoutHousehold()
    navigate('/login')
  }

  return (
    <div className="min-h-svh bg-pantry-paper text-pantry-ink">
      <header className="bg-pantry-leaf text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-3xl font-bold leading-tight">My Pantry</h1>
          <nav className="flex flex-wrap items-center gap-2">
            {signedIn ? (
              <>
                <NavLink to="/" end className={navClass}>
                  Inventory
                </NavLink>
                <NavLink to="/scan" className={navClass}>
                  Scan
                </NavLink>
                <a
                  href="/admin/"
                  className="rounded-full px-4 py-2 text-sm font-semibold text-white/90 hover:bg-white/10"
                >
                  Admin
                </a>
                <button
                  type="button"
                  onClick={() => {
                    void logout()
                  }}
                  className="rounded-full px-4 py-2 text-sm font-semibold text-white/90 hover:bg-white/10"
                >
                  Log out
                </button>
              </>
            ) : (
              <NavLink to="/login" className={navClass}>
                Sign in
              </NavLink>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
