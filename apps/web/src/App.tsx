import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './lib/auth'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { LoginPage } from '@/pages/auth/LoginPage'
import { SignupPage } from '@/pages/auth/SignupPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { TicketListPage } from '@/pages/tickets/TicketListPage'
import { TicketDetailPage } from '@/pages/tickets/TicketDetailPage'
import { AssetListPage } from '@/pages/assets/AssetListPage'
import { AssetDetailPage } from '@/pages/assets/AssetDetailPage'
import { ClientListPage } from '@/pages/clients/ClientListPage'
import { AlertsPage } from '@/pages/alerts/AlertsPage'

interface ProtectedRouteProps {
  children: React.ReactNode
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated } = useAuthStore()

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

function App() {
  const { token, refreshToken } = useAuthStore()

  useEffect(() => {
    if (token) {
      const interval = setInterval(refreshToken, 15 * 60 * 1000)
      return () => clearInterval(interval)
    }
  }, [token, refreshToken])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<div className="min-h-screen flex items-center justify-center">Forgot Password Page</div>} />

        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Tickets */}
          <Route path="/tickets" element={<TicketListPage />} />
          <Route path="/tickets/:id" element={<TicketDetailPage />} />
          <Route path="/tickets/new" element={<div className="text-center py-12">New Ticket Page</div>} />

          {/* Clients */}
          <Route path="/clients" element={<ClientListPage />} />
          <Route path="/clients/:id" element={<div className="text-center py-12">Client Detail Page</div>} />
          <Route path="/clients/new" element={<div className="text-center py-12">New Client Page</div>} />

          {/* Assets */}
          <Route path="/assets" element={<AssetListPage />} />
          <Route path="/assets/:id" element={<AssetDetailPage />} />

          {/* Alerts */}
          <Route path="/alerts" element={<AlertsPage />} />

          {/* Contracts */}
          <Route path="/contracts" element={<div className="text-center py-12">Contracts Page</div>} />
          <Route path="/contracts/:id" element={<div className="text-center py-12">Contract Detail Page</div>} />

          {/* Projects */}
          <Route path="/projects" element={<div className="text-center py-12">Projects Page</div>} />

          {/* Scripts */}
          <Route path="/scripts" element={<div className="text-center py-12">Scripts Page</div>} />
          <Route path="/scripts/:id" element={<div className="text-center py-12">Script Detail Page</div>} />

          {/* Policies */}
          <Route path="/policies" element={<div className="text-center py-12">Policies Page</div>} />

          {/* Patches */}
          <Route path="/patches" element={<div className="text-center py-12">Patches Page</div>} />

          {/* Runbooks */}
          <Route path="/runbooks" element={<div className="text-center py-12">Runbooks Page</div>} />

          {/* Reports */}
          <Route path="/reports" element={<div className="text-center py-12">Reports Page</div>} />

          {/* Settings */}
          <Route path="/settings" element={<div className="text-center py-12">Settings Page</div>} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
