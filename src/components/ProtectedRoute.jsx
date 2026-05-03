import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Layout from './Layout'

export default function ProtectedRoute({ children, roles }) {
  const { user, profile, loading } = useAuth()

  // Still loading — don't render anything yet
  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', 
      minHeight:'100vh', fontSize:'14px', color:'#888' }}>
      Loading...
    </div>
  )

  // Not logged in → send to login page
  if (!user) return <Navigate to="/login" />

  // Logged in but wrong role → send home
  if (roles && profile && !roles.includes(profile.role)) {
    return <Navigate to="/" />
  }

  return <Layout>{children}</Layout>
}