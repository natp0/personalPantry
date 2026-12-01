import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'

import { getStaffToken } from './api'
import { Layout } from './components/Layout'
import { InventoryPage } from './pages/InventoryPage'
import { LoginPage } from './pages/LoginPage'
import { ScanPage } from './pages/ScanPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route index element={<InventoryPage />} />
            <Route path="scan" element={<ScanPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

function RequireAuth() {
  if (!getStaffToken()) {
    return <Navigate to="/login" replace />
  }
  return <Outlet />
}
