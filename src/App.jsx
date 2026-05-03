import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Medicines from './pages/Medicines'
import AddMedicine from './pages/AddMedicine'
import Issuances from './pages/Issuances'
import Alerts from './pages/Alerts'
import Reports from './pages/Reports'
import Users from './pages/Users'
import AuditLog from './pages/AuditLog'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public route — anyone can see this */}
          <Route path="/login" element={<Login />} />

          {/* Protected routes — must be logged in */}
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/medicines" element={<ProtectedRoute><Medicines /></ProtectedRoute>} />
          <Route path="/medicines/add" element={<ProtectedRoute roles={['pharmacist','manager']}><AddMedicine /></ProtectedRoute>} />
          <Route path="/issuances" element={<ProtectedRoute roles={['pharmacist','manager']}><Issuances /></ProtectedRoute>} />
          <Route path="/alerts" element={<ProtectedRoute roles={['pharmacist','manager']}><Alerts /></ProtectedRoute>} />

          {/* Manager-only routes */}
          <Route path="/reports" element={<ProtectedRoute roles={['manager']}><Reports /></ProtectedRoute>} />
          <Route path="/users" element={<ProtectedRoute roles={['manager']}><Users /></ProtectedRoute>} />
          <Route path="/audit-log" element={<ProtectedRoute roles={['manager']}><AuditLog /></ProtectedRoute>} />

          {/* Redirect anything unknown to home */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}