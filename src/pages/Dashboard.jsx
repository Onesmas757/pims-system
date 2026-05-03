import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function Dashboard() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    totalMedicines: 0,
    lowStock: 0,
    outOfStock: 0,
    expiringSoon: 0,
    pendingIssuances: 0,
  })
  const [recentMedicines, setRecentMedicines] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  async function fetchDashboardData() {
    const today = new Date()
    const in30Days = new Date()
    in30Days.setDate(today.getDate() + 30)

    // Fetch all medicines
    const { data: medicines } = await supabase
      .from('medicines')
      .select('*')
      .order('created_at', { ascending: false })

    if (medicines) {
      const low = medicines.filter(m => 
        m.quantity_in_stock > 0 && m.quantity_in_stock <= m.reorder_level
      )
      const out = medicines.filter(m => m.quantity_in_stock === 0)
      const expiring = medicines.filter(m => {
        const exp = new Date(m.expiry_date)
        return exp >= today && exp <= in30Days
      })

      setStats({
        totalMedicines: medicines.length,
        lowStock: low.length,
        outOfStock: out.length,
        expiringSoon: expiring.length,
      })
      setRecentMedicines(medicines.slice(0, 6))
    }

    // Pending issuances count
    const { count } = await supabase
      .from('issuances')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending')

    setStats(prev => ({ ...prev, pendingIssuances: count || 0 }))
    setLoading(false)
  }

  function getMedicineStatus(medicine) {
    const daysToExpiry = Math.floor(
      (new Date(medicine.expiry_date) - new Date()) / (1000 * 60 * 60 * 24)
    )
    if (daysToExpiry < 0)   return { label: 'Expired',       color: '#dc2626', bg: '#fef2f2' }
    if (daysToExpiry <= 30) return { label: 'Expiring Soon', color: '#d97706', bg: '#fffbeb' }
    if (medicine.quantity_in_stock === 0) return { label: 'Out of Stock', color: '#dc2626', bg: '#fef2f2' }
    if (medicine.quantity_in_stock <= medicine.reorder_level) return { label: 'Low Stock', color: '#d97706', bg: '#fffbeb' }
    return { label: 'In Stock', color: '#16a34a', bg: '#f0fdf4' }
  }

  if (loading) return <div style={styles.loading}>Loading dashboard...</div>

  const statCards = [
    { label: 'Total Medicines', value: stats.totalMedicines, color: '#1a5c3a', bg: '#f0fdf4', icon: '💊' },
    { label: 'Low Stock',       value: stats.lowStock,       color: '#d97706', bg: '#fffbeb', icon: '⚠️' },
    { label: 'Out of Stock',    value: stats.outOfStock,     color: '#dc2626', bg: '#fef2f2', icon: '🚫' },
    { label: 'Expiring Soon',   value: stats.expiringSoon,   color: '#7c3aed', bg: '#f5f3ff', icon: '📅' },
    { label: 'Pending Issuances', value: stats.pendingIssuances, color: '#1d4ed8', bg: '#eff6ff', icon: '📦' },
  ]

  return (
    <div>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Good morning, {profile?.full_name} 👋</h1>
          <p style={styles.sub}>Here's what's happening in the pharmacy today.</p>
        </div>
        <span style={styles.date}>{new Date().toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}</span>
      </div>

      {/* Stat cards */}
      <div style={styles.statsGrid}>
        {statCards.map(card => (
          <div key={card.label} style={{ ...styles.statCard, background: card.bg }}>
            <div style={styles.statIcon}>{card.icon}</div>
            <div style={{ ...styles.statValue, color: card.color }}>{card.value}</div>
            <div style={styles.statLabel}>{card.label}</div>
          </div>
        ))}
      </div>

      {/* Recent medicines */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>Medicine Stock Overview</h2>
          <button onClick={() => navigate('/medicines')} style={styles.viewAll}>View all →</button>
        </div>
        <div style={styles.table}>
          <div style={styles.tableHeader}>
            <span>Medicine</span>
            <span>Batch</span>
            <span>Quantity</span>
            <span>Expiry Date</span>
            <span>Status</span>
          </div>
          {recentMedicines.map(med => {
            const status = getMedicineStatus(med)
            return (
              <div key={med.medicine_id} style={styles.tableRow}>
                <span style={styles.medName}>{med.medicine_name}</span>
                <span style={styles.batch}>{med.batch_number || '—'}</span>
                <span style={{ fontWeight:'500' }}>{med.quantity_in_stock} {med.unit_of_measure}</span>
                <span style={{ color:'#555' }}>{new Date(med.expiry_date).toLocaleDateString('en-GB')}</span>
                <span style={{ ...styles.statusBadge, background: status.bg, color: status.color }}>
                  {status.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

const styles = {
  loading: { padding:'40px', color:'#888' },
  header: { display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'28px' },
  title: { fontSize:'22px', fontWeight:'600', color:'#111', margin:'0 0 4px' },
  sub: { fontSize:'14px', color:'#888', margin:0 },
  date: { fontSize:'13px', color:'#888' },
  statsGrid: { display:'grid', gridTemplateColumns:'repeat(5, 1fr)', gap:'14px', marginBottom:'32px' },
  statCard: { padding:'20px', borderRadius:'12px', textAlign:'center' },
  statIcon: { fontSize:'22px', marginBottom:'8px' },
  statValue: { fontSize:'28px', fontWeight:'700', marginBottom:'4px' },
  statLabel: { fontSize:'12px', color:'#666' },
  section: { background:'white', borderRadius:'12px', border:'1px solid #eee', overflow:'hidden' },
  sectionHeader: { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'16px 20px', borderBottom:'1px solid #eee' },
  sectionTitle: { fontSize:'15px', fontWeight:'600', color:'#222', margin:0 },
  viewAll: { background:'none', border:'none', color:'#1a5c3a', fontSize:'13px', cursor:'pointer', fontWeight:'500' },
  table: { width:'100%' },
  tableHeader: { display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr 1fr', padding:'10px 20px', background:'#f9f9f9', fontSize:'12px', fontWeight:'500', color:'#888', gap:'10px' },
  tableRow: { display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr 1fr', padding:'13px 20px', borderBottom:'1px solid #f0f0f0', fontSize:'13px', gap:'10px', alignItems:'center' },
  medName: { fontWeight:'500', color:'#222' },
  batch: { color:'#888', fontFamily:'monospace', fontSize:'12px' },
  statusBadge: { display:'inline-block', padding:'3px 10px', borderRadius:'20px', fontSize:'11px', fontWeight:'500', textAlign:'center' },
}