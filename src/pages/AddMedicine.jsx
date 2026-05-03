import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function AddMedicine() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, profile } = useAuth()
  const editing = location.state?.medicine // if editing an existing medicine

  const [form, setForm] = useState({
    medicine_name: '', batch_number: '', quantity_in_stock: '',
    reorder_level: '10', expiry_date: '', unit_of_measure: 'tablets', supplier_id: ''
  })
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchSuppliers()
    if (editing) {
      setForm({
        medicine_name: editing.medicine_name,
        batch_number: editing.batch_number || '',
        quantity_in_stock: editing.quantity_in_stock,
        reorder_level: editing.reorder_level,
        expiry_date: editing.expiry_date,
        unit_of_measure: editing.unit_of_measure,
        supplier_id: editing.supplier_id || ''
      })
    }
  }, [])

  async function fetchSuppliers() {
    const { data } = await supabase.from('suppliers').select('*').order('supplier_name')
    setSuppliers(data || [])
  }

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const payload = {
      ...form,
      quantity_in_stock: parseInt(form.quantity_in_stock),
      reorder_level: parseInt(form.reorder_level),
      supplier_id: form.supplier_id || null,
      updated_at: new Date().toISOString()
    }

    let result
    if (editing) {
      result = await supabase.from('medicines').update(payload).eq('medicine_id', editing.medicine_id)
    } else {
      result = await supabase.from('medicines').insert([payload])
    }

    if (result.error) {
      setError(result.error.message)
      setLoading(false)
      return
    }

    // Log to audit trail
    await supabase.from('audit_logs').insert([{
      user_id: user.id,
      action: editing
        ? `Updated medicine: ${form.medicine_name}`
        : `Added new medicine: ${form.medicine_name}`,
      entity_type: 'medicine',
    }])

    navigate('/medicines')
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>{editing ? 'Edit Medicine' : 'Add New Medicine'}</h1>
        <p style={styles.sub}>
          {editing ? 'Update the medicine details below.' : 'Fill in the details to add a new medicine to the inventory.'}
        </p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.grid}>
            <div style={styles.field}>
              <label style={styles.label}>Medicine Name *</label>
              <input name="medicine_name" value={form.medicine_name} onChange={handleChange}
                style={styles.input} placeholder="e.g. Paracetamol 500mg" required />
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Batch Number</label>
              <input name="batch_number" value={form.batch_number} onChange={handleChange}
                style={styles.input} placeholder="e.g. PC2024A" />
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Quantity in Stock *</label>
              <input name="quantity_in_stock" type="number" min="0" value={form.quantity_in_stock}
                onChange={handleChange} style={styles.input} required />
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Reorder Level *</label>
              <input name="reorder_level" type="number" min="0" value={form.reorder_level}
                onChange={handleChange} style={styles.input} required />
              <span style={styles.hint}>Alert triggers when stock falls below this number</span>
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Expiry Date *</label>
              <input name="expiry_date" type="date" value={form.expiry_date}
                onChange={handleChange} style={styles.input} required />
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Unit of Measure</label>
              <select name="unit_of_measure" value={form.unit_of_measure}
                onChange={handleChange} style={styles.input}>
                {['tablets','capsules','sachets','bottles','vials','ampoules','syrup (ml)','injection'].map(u => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>

            <div style={{ ...styles.field, gridColumn: '1 / -1' }}>
              <label style={styles.label}>Supplier</label>
              <select name="supplier_id" value={form.supplier_id} onChange={handleChange} style={styles.input}>
                <option value="">— Select supplier —</option>
                {suppliers.map(s => (
                  <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>
                ))}
              </select>
            </div>
          </div>

          {error && <p style={styles.error}>⚠️ {error}</p>}

          <div style={styles.actions}>
            <button type="button" onClick={() => navigate('/medicines')} style={styles.cancelBtn}>
              Cancel
            </button>
            <button type="submit" style={styles.submitBtn} disabled={loading}>
              {loading ? 'Saving...' : editing ? 'Update Medicine' : 'Add Medicine'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const styles = {
  page: { maxWidth:'680px' },
  card: { background:'white', padding:'32px', borderRadius:'12px', border:'1px solid #eee' },
  title: { fontSize:'20px', fontWeight:'600', margin:'0 0 4px' },
  sub: { color:'#888', fontSize:'14px', margin:'0 0 28px' },
  form: { display:'flex', flexDirection:'column', gap:'20px' },
  grid: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'16px' },
  field: { display:'flex', flexDirection:'column', gap:'6px' },
  label: { fontSize:'13px', fontWeight:'500', color:'#333' },
  input: { padding:'10px 12px', border:'1px solid #ddd', borderRadius:'8px', fontSize:'14px', outline:'none' },
  hint: { fontSize:'11px', color:'#aaa' },
  error: { color:'#dc2626', fontSize:'13px' },
  actions: { display:'flex', gap:'10px', justifyContent:'flex-end' },
  cancelBtn: { padding:'10px 20px', background:'white', border:'1px solid #ddd', borderRadius:'8px', fontSize:'14px', cursor:'pointer' },
  submitBtn: { padding:'10px 24px', background:'#1a5c3a', color:'white', border:'none', borderRadius:'8px', fontSize:'14px', fontWeight:'500', cursor:'pointer' },
}