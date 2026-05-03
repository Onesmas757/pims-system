import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function Issuances() {
  const { user, profile } = useAuth()
  const [issuances, setIssuances] = useState([])
  const [medicines, setMedicines] = useState([])
  const [wards, setWards] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ medicine_id: '', ward_id: '', quantity_issued: '', notes: '' })
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState('pending')

  const isDoctor = ['doctor', 'ward_incharge'].includes(profile?.role)
  const isPharmacist = ['pharmacist', 'manager'].includes(profile?.role)

  useEffect(() => {
    fetchAll()
  }, [tab])

  async function fetchAll() {
    const { data } = await supabase
      .from('issuances')
      .select(`
        *, 
        medicines(medicine_name, unit_of_measure),
        ward_dept(ward_name),
        requester:users!issuances_requested_by_fkey(full_name),
        approver:users!issuances_approved_by_fkey(full_name)
      `)
      .eq('status', tab)
      .order('requested_at', { ascending: false })
    setIssuances(data || [])

    const { data: meds } = await supabase.from('medicines')
      .select('medicine_id, medicine_name, quantity_in_stock, unit_of_measure')
      .gt('quantity_in_stock', 0).order('medicine_name')
    setMedicines(meds || [])

    const { data: wardData } = await supabase.from('ward_dept').select('*').order('ward_name')
    setWards(wardData || [])
  }

  async function handleRequest(e) {
    e.preventDefault()
    setLoading(true)
    await supabase.from('issuances').insert([{
      medicine_id: parseInt(form.medicine_id),
      ward_id: parseInt(form.ward_id),
      quantity_issued: parseInt(form.quantity_issued),
      notes: form.notes,
      requested_by: user.id,
      status: 'pending'
    }])
    await supabase.from('audit_logs').insert([{
      user_id: user.id,
      action: `Requested issuance of ${form.quantity_issued} units`,
      entity_type: 'issuance'
    }])
    setForm({ medicine_id:'', ward_id:'', quantity_issued:'', notes:'' })
    setShowForm(false)
    setTab('pending')
    fetchAll()
    setLoading(false)
  }

  async function handleApprove(issuance) {
    // Deduct stock atomically
    const { data: med } = await supabase
      .from('medicines').select('quantity_in_stock')
      .eq('medicine_id', issuance.medicine_id).single()

    if (med.quantity_in_stock < issuance.quantity_issued) {
      alert('Not enough stock to approve this issuance.')
      return
    }

    await supabase.from('medicines').update({
      quantity_in_stock: med.quantity_in_stock - issuance.quantity_issued,
      updated_at: new Date().toISOString()
    }).eq('medicine_id', issuance.medicine_id)

    await supabase.from('issuances').update({
      status: 'approved', approved_by: user.id, actioned_at: new Date().toISOString()
    }).eq('issuance_id', issuance.issuance_id)

    await supabase.from('audit_logs').insert([{
      user_id: user.id,
      action: `Approved issuance of ${issuance.quantity_issued} units of ${issuance.medicines?.medicine_name} to ${issuance.ward_dept?.ward_name}`,
      entity_type: 'issuance', entity_id: issuance.issuance_id
    }])

    fetchAll()
  }

  async function handleReject(issuance) {
    await supabase.from('issuances').update({
      status: 'rejected', approved_by: user.id, actioned_at: new Date().toISOString()
    }).eq('issuance_id', issuance.issuance_id)

    await supabase.from('audit_logs').insert([{
      user_id: user.id,
      action: `Rejected issuance request for ${issuance.medicines?.medicine_name}`,
      entity_type: 'issuance', entity_id: issuance.issuance_id
    }])

    fetchAll()
  }

  const statusColors = {
    pending:  { color:'#d97706', bg:'#fffbeb' },
    approved: { color:'#16a34a', bg:'#f0fdf4' },
    rejected: { color:'#dc2626', bg:'#fef2f2' },
  }

  return (
    <div>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Issuances</h1>
          <p style={styles.sub}>Medicine dispensing requests and approvals</p>
        </div>
        {isDoctor && (
          <button onClick={() => setShowForm(!showForm)} style={styles.addBtn}>
            {showForm ? '✕ Cancel' : '➕ Request Medicine'}
          </button>
        )}
      </div>

      {/* Request form — only for doctors */}
      {showForm && isDoctor && (
        <div style={styles.formCard}>
          <h3 style={styles.formTitle}>New Medicine Request</h3>
          <form onSubmit={handleRequest} style={styles.form}>
            <div style={styles.formGrid}>
              <div style={styles.field}>
                <label style={styles.label}>Medicine *</label>
                <select value={form.medicine_id} onChange={e => setForm(p => ({...p, medicine_id: e.target.value}))}
                  style={styles.input} required>
                  <option value="">— Select medicine —</option>
                  {medicines.map(m => (
                    <option key={m.medicine_id} value={m.medicine_id}>
                      {m.medicine_name} ({m.quantity_in_stock} {m.unit_of_measure} available)
                    </option>
                  ))}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Ward *</label>
                <select value={form.ward_id} onChange={e => setForm(p => ({...p, ward_id: e.target.value}))}
                  style={styles.input} required>
                  <option value="">— Select ward —</option>
                  {wards.map(w => <option key={w.ward_id} value={w.ward_id}>{w.ward_name}</option>)}
                </select>
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Quantity *</label>
                <input type="number" min="1" value={form.quantity_issued}
                  onChange={e => setForm(p => ({...p, quantity_issued: e.target.value}))}
                  style={styles.input} required />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Notes</label>
                <input value={form.notes} onChange={e => setForm(p => ({...p, notes: e.target.value}))}
                  style={styles.input} placeholder="Optional notes..." />
              </div>
            </div>
            <button type="submit" style={styles.submitBtn} disabled={loading}>
              {loading ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>
      )}

      {/* Tabs */}
      <div style={styles.tabs}>
        {['pending','approved','rejected'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{ ...styles.tab, background: tab === t ? '#1a5c3a' : 'white',
              color: tab === t ? 'white' : '#555' }}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Issuances list */}
      <div style={styles.card}>
        {issuances.length === 0 && <div style={styles.empty}>No {tab} issuances found.</div>}
        {issuances.map(iss => {
          const sc = statusColors[iss.status]
          return (
            <div key={iss.issuance_id} style={styles.issRow}>
              <div style={styles.issMain}>
                <span style={styles.medName}>{iss.medicines?.medicine_name}</span>
                <span style={styles.issDetail}>
                  {iss.quantity_issued} {iss.medicines?.unit_of_measure} → {iss.ward_dept?.ward_name}
                </span>
                <span style={styles.issDetail}>
                  Requested by {iss.requester?.full_name || '—'} · {new Date(iss.requested_at).toLocaleDateString('en-GB')}
                </span>
                {iss.notes && <span style={styles.notes}>"{iss.notes}"</span>}
              </div>
              <div style={styles.issRight}>
                <span style={{ ...styles.badge, background:sc.bg, color:sc.color }}>
                  {iss.status}
                </span>
                {isPharmacist && iss.status === 'pending' && (
                  <div style={{ display:'flex', gap:'8px', marginTop:'8px' }}>
                    <button onClick={() => handleApprove(iss)} style={styles.approveBtn}>✓ Approve</button>
                    <button onClick={() => handleReject(iss)} style={styles.rejectBtn}>✕ Reject</button>
                  </div>
                )}
              </div>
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
  addBtn: { padding:'10px 18px', background:'#1d4ed8', color:'white', border:'none', borderRadius:'8px', fontSize:'13px', fontWeight:'500', cursor:'pointer' },
  formCard: { background:'white', padding:'24px', borderRadius:'12px', border:'1px solid #ddd', marginBottom:'20px' },
  formTitle: { fontSize:'15px', fontWeight:'600', margin:'0 0 16px' },
  form: { display:'flex', flexDirection:'column', gap:'16px' },
  formGrid: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'14px' },
  field: { display:'flex', flexDirection:'column', gap:'6px' },
  label: { fontSize:'13px', fontWeight:'500', color:'#333' },
  input: { padding:'10px 12px', border:'1px solid #ddd', borderRadius:'8px', fontSize:'14px' },
  submitBtn: { padding:'10px 24px', background:'#1d4ed8', color:'white', border:'none', borderRadius:'8px', fontSize:'14px', fontWeight:'500', cursor:'pointer', alignSelf:'flex-start' },
  tabs: { display:'flex', gap:'6px', marginBottom:'16px' },
  tab: { padding:'7px 18px', border:'1px solid #ddd', borderRadius:'20px', fontSize:'13px', cursor:'pointer', fontWeight:'500' },
  card: { background:'white', borderRadius:'12px', border:'1px solid #eee', overflow:'hidden' },
  empty: { padding:'40px', textAlign:'center', color:'#aaa', fontSize:'14px' },
  issRow: { display:'flex', justifyContent:'space-between', alignItems:'flex-start', padding:'16px 20px', borderBottom:'1px solid #f5f5f5' },
  issMain: { display:'flex', flexDirection:'column', gap:'3px' },
  medName: { fontSize:'14px', fontWeight:'600', color:'#222' },
  issDetail: { fontSize:'12px', color:'#888' },
  notes: { fontSize:'12px', color:'#555', fontStyle:'italic' },
  issRight: { display:'flex', flexDirection:'column', alignItems:'flex-end' },
  badge: { padding:'3px 10px', borderRadius:'20px', fontSize:'12px', fontWeight:'500' },
  approveBtn: { padding:'6px 14px', background:'#f0fdf4', color:'#16a34a', border:'1px solid #bbf7d0', borderRadius:'6px', fontSize:'12px', cursor:'pointer', fontWeight:'500' },
  rejectBtn: { padding:'6px 14px', background:'#fef2f2', color:'#dc2626', border:'1px solid #fecaca', borderRadius:'6px', fontSize:'12px', cursor:'pointer', fontWeight:'500' },
}