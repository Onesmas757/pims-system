import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const links = [
  { path: '/',              label: 'Dashboard',   icon: '📊', roles: ['pharmacist','manager','doctor','ward_incharge'] },
  { path: '/medicines',     label: 'Medicines',   icon: '💊', roles: ['pharmacist','manager','doctor','ward_incharge'] },
  { path: '/medicines/add', label: 'Add Medicine',icon: '➕', roles: ['pharmacist','manager'] },
  { path: '/issuances',     label: 'Issuances',   icon: '📦', roles: ['pharmacist','manager'] },
  { path: '/alerts',        label: 'Alerts',      icon: '🔔', roles: ['pharmacist','manager'] },
  { path: '/reports',       label: 'Reports',     icon: '📄', roles: ['manager'] },
  { path: '/users',         label: 'Users',       icon: '👥', roles: ['manager'] },
  { path: '/audit-log',     label: 'Audit Log',   icon: '📋', roles: ['manager'] },
]

export default function Sidebar({ isOpen, onClose }) {
  const { profile, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  const visibleLinks = links.filter(link =>
    profile && link.roles.includes(profile.role)
  )

  const roleColors = {
    manager: '#7c3aed',
    pharmacist: '#1a5c3a',
    doctor: '#1d4ed8',
    ward_incharge: '#b45309'
  }

  const roleColor = roleColors[profile?.role] || '#1a5c3a'

  return (
    <div
      className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}
      style={{
        width: '220px',
        minHeight: '100vh',
        background: 'white',
        borderRight: '1px solid #eee',
        display: 'flex',
        flexDirection: 'column',
        padding: '20px 0',
        flexShrink: 0,
        position: 'fixed',
        top: 0,
        left: 0,
        bottom: 0,
        overflowY: 'auto',
        zIndex: 1000,
        transition: 'transform 0.3s ease',
      }}
    >
      {/* Logo */}
      <div style={styles.logo}>
        <span style={{ fontSize:'22px', fontWeight:'700', color: roleColor }}>PIMS</span>
        <span style={styles.logoSub}>Ruharo Mission Hospital</span>
      </div>

      {/* User info */}
      <div style={{ ...styles.userCard, borderLeft: `3px solid ${roleColor}` }}>
        <div style={styles.userName}>{profile?.full_name || 'User'}</div>
        <div style={{ ...styles.roleTag, background: roleColor }}>
          {profile?.role?.replace('_', ' ').toUpperCase()}
        </div>
      </div>

      {/* Navigation links */}
      <nav style={styles.nav}>
        {visibleLinks.map(link => {
          const isActive = location.pathname === link.path
          return (
            <Link
              key={link.path}
              to={link.path}
              onClick={onClose}
              style={{
                ...styles.link,
                background: isActive ? roleColor : 'transparent',
                color: isActive ? 'white' : '#555',
              }}
            >
              <span>{link.icon}</span>
              <span>{link.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Sign out */}
      <button onClick={handleSignOut} style={styles.signOut}>
        🚪 Sign Out
      </button>
    </div>
  )
}

const styles = {
  logo: {
    padding: '0 20px 16px', borderBottom: '1px solid #eee',
    display: 'flex', flexDirection: 'column', gap: '2px',
  },
  logoSub: { fontSize: '10px', color: '#999', letterSpacing: '0.03em' },
  userCard: {
    margin: '16px 20px', padding: '10px 12px',
    background: '#f9f9f9', borderRadius: '8px',
  },
  userName: { fontSize: '13px', fontWeight: '500', color: '#222', marginBottom: '4px' },
  roleTag: {
    display: 'inline-block', fontSize: '10px', color: 'white',
    padding: '2px 7px', borderRadius: '20px', fontWeight: '500',
  },
  nav: { flex: 1, padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '2px' },
  link: {
    display: 'flex', alignItems: 'center', gap: '10px',
    padding: '9px 12px', borderRadius: '8px', textDecoration: 'none',
    fontSize: '13px', fontWeight: '500', transition: 'all 0.15s',
  },
  signOut: {
    margin: '12px 12px 20px', padding: '10px 12px',
    background: 'none', border: '1px solid #eee',
    borderRadius: '8px', cursor: 'pointer',
    fontSize: '13px', color: '#888',
    textAlign: 'left', width: 'calc(100% - 24px)',
  }
}