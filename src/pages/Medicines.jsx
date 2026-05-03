import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function Medicines() {
  const [medicines, setMedicines] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const { profile } = useAuth()
  const navigate = useNavigate()

  useEffect(() => { fetchMedicines() }, [])

  async function fetchMedicines() {
    const { data } = await supabase
      .from('medicines')
      .select('*, suppliers(supplier_name)')
      .order('medicine_name')
    setMedicines(data || [])
    setLoading(false)
  }

  function getStatus(med) {
    const days = Math.floor((new Date(med.expiry_date) - new Date()) / 86400000)
    if (days < 0)   return { label:'Expired',       color:'#dc2626', bg:'#fef2f2', priority:4 }
    if (days <= 30) return { label:'Expiring Soon', color:'#d97706', bg:'#fffbeb', priority:3 }
    if (med.quantity_in_stock === 0) return { label:'Out of Stock', color:'#dc2626', bg:'#fef2f2', priority:4 }
    if (med.quantity_in_stock <= med.reorder_level) return { label:'Low Stock', color:'#d97706', bg:'#fffbeb', priority:2 }
    return { label:'In Stock', color:'#16a34a', bg:'#f0fdf4', priority:1 }
  }

  const filtered = medicines
    .filter(m => m.medicine_name.toLowerCase().includes(search.toLowerCase()) ||
                 (m.batch_number || '').toLowerCase().includes(search.toLowerCase()))
    .filter(m => {
      if (filter === 'all') return true
      const status = getStatus(m).label.toLowerCase().replace(' ', '_')
      return filter === status
    })

  const canEdit = ['pharmacist', 'manager'].includes(profile?.role)

  return (
    <div>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Medicines</h1>
          <p style={styles.sub}>{medicines.length} medicines in inventory</p>
        </div>
        {canEdit && (
          <button onClick={() => navigate('/medicines/add')} style={styles.addBtn}>
            ➕ Add Medicine
          </button>
        )}
      </div>

      {/* Search and filter bar */}
      <div style={styles.toolbar}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or batch number..."
          style={styles.search}
        />
        <div style={styles.filters}>
          {['all','in_stock','low_stock','out_of_stock','expiring_soon','expired'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{ ...styles.filterBtn, background: filter === f ? '#1a5c3a' : 'white',
                       color: filter === f ? 'white' : '#555' }}
            >
              {f.replace(/_/g,' ').replace(/\b\w/g, c => c.toUpperCase())}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div style={styles.card}>
        <div style={styles.tableHead}>
          <span>Medicine Name</span>
          <span>Batch</span>
          <span>Qty in Stock</span>
          <span>Reorder Level</span>
          <span>Expiry Date</span>
          <span>Supplier</span>
          <span>Status</span>
          {canEdit && <span>Action</span>}
        </div>

        {loading && <div style={styles.empty}>Loading...</div>}

        {!loading && filtered.length === 0 && (
          <div style={styles.empty}>No medicines found.</div>
        )}

        {filtered.map(med => {
          const status = getStatus(med)
          return (
            <div key={med.medicine_id} style={styles.tableRow}>
              <span style={styles.medName}>{med.medicine_name}</span>
              <span style={styles.mono}>{med.batch_number || '—'}</span>
              <span style={{ fontWeight:'600', color: med.quantity_in_stock === 0 ? '#dc2626' : '#222' }}>
                {med.quantity_in_stock} {med.unit_of_measure}
              </span>
              <span style={{ color:'#888' }}>{med.reorder_level}</span>
              <span>{new Date(med.expiry_date).toLocaleDateString('en-GB')}</span>
              <span style={{ color:'#555', fontSize:'12px' }}>
                {med.suppliers?.supplier_name || '—'}
              </span>
              <span style={{ ...styles.badge, background:status.bg, color:status.color }}>
                {status.label}
              </span>
              {canEdit && (
                <button
                  onClick={() => navigate('/medicines/add', { state: { medicine: med } })}
                  style={styles.editBtn}
                >
                  Edit
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const styles = {
  header: { display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'24px' },
  title: { fontSize:'22px', fontWeight:'600', margin:'0 0 4px' },
  sub: { fontSize:'14px', color:'#888', margin:0 },
  addBtn: { padding:'10px 18px', background:'#1a5c3a', color:'white', border:'none', borderRadius:'8px', fontSize:'13px', fontWeight:'500', cursor:'pointer' },
  toolbar: { display:'flex', flexDirection:'column', gap:'12px', marginBottom:'20px' },
  search: { padding:'10px 14px', border:'1px solid #ddd', borderRadius:'8px', fontSize:'14px', width:'100%', boxSizing:'border-box' },
  filters: { display:'flex', gap:'6px', flexWrap:'wrap' },
  filterBtn: { padding:'6px 12px', border:'1px solid #ddd', borderRadius:'20px', fontSize:'12px', cursor:'pointer', fontWeight:'500' },
  card: { background:'white', borderRadius:'12px', border:'1px solid #eee', overflow:'hidden' },
  tableHead: { display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr 1fr 1.5fr 1fr 0.7fr', padding:'10px 20px', background:'#f9f9f9', fontSize:'12px', fontWeight:'500', color:'#888', gap:'10px' },
  tableRow: { display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr 1fr 1.5fr 1fr 0.7fr', padding:'13px 20px', borderBottom:'1px solid #f5f5f5', fontSize:'13px', gap:'10px', alignItems:'center' },
  medName: { fontWeight:'500' },
  mono: { fontFamily:'monospace', fontSize:'12px', color:'#888' },
  badge: { display:'inline-block', padding:'3px 10px', borderRadius:'20px', fontSize:'11px', fontWeight:'500' },
  editBtn: { padding:'5px 12px', background:'#f0f0f0', border:'none', borderRadius:'6px', fontSize:'12px', cursor:'pointer' },
  empty: { padding:'40px', textAlign:'center', color:'#aaa' },
}