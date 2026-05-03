import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

export default function Users() {
  const [users, setUsers] = useState([])
  const [editingId, setEditingId] = useState(null)

  useEffect(() => {
    supabase.from('users').select('*').order('created_at', { ascending:false })
      .then(({ data }) => setUsers(data || []))
  }, [])

  async function updateRole(userId, newRole) {
    await supabase.from('users').update({ role: newRole }).eq('user_id', userId)
    setUsers(prev => prev.map(u => u.user_id === userId ? { ...u, role: newRole } : u))
    setEditingId(null)
  }

  const roleColors = { manager:'#7c3aed', pharmacist:'#1a5c3a', doctor:'#1d4ed8', ward_incharge:'#b45309' }

  return (
    <div>
      <h1 style={{ fontSize:'22px', fontWeight:'600', margin:'0 0 8px' }}>User Management</h1>
      <p style={{ fontSize:'14px', color:'#888', margin:'0 0 24px' }}>Manage user accounts and roles</p>

      <div style={{ background:'white', borderRadius:'12px', border:'1px solid #eee', overflow:'hidden' }}>
        <div style={styles.head}>
          <span>Name</span><span>Email</span><span>Phone</span><span>Role</span><span>Action</span>
        </div>
        {users.map(u => (
          <div key={u.user_id} style={styles.row}>
            <span style={{ fontWeight:'500', fontSize:'13px' }}>{u.full_name}</span>
            <span style={{ fontSize:'13px', color:'#555' }}>{u.email}</span>
            <span style={{ fontSize:'13px', color:'#888' }}>{u.phone_number || '—'}</span>
            <span>
              {editingId === u.user_id ? (
                <select defaultValue={u.role} onChange={e => updateRole(u.user_id, e.target.value)}
                  style={{ padding:'4px 8px', border:'1px solid #ddd', borderRadius:'6px', fontSize:'12px' }}>
                  <option value="pharmacist">Pharmacist</option>
                  <option value="manager">Manager</option>
                  <option value="doctor">Doctor</option>
                  <option value="ward_incharge">Ward In-charge</option>
                </select>
              ) : (
                <span style={{ padding:'3px 10px', borderRadius:'20px', fontSize:'11px', fontWeight:'500',
                  background: roleColors[u.role] + '22', color: roleColors[u.role] }}>
                  {u.role?.replace('_',' ')}
                </span>
              )}
            </span>
            <button onClick={() => setEditingId(editingId === u.user_id ? null : u.user_id)}
              style={styles.editBtn}>
              {editingId === u.user_id ? 'Cancel' : 'Change Role'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
const styles = {
  head: { display:'grid', gridTemplateColumns:'1.5fr 2fr 1fr 1fr 1fr', padding:'10px 20px', background:'#f9f9f9', fontSize:'12px', fontWeight:'500', color:'#888', gap:'10px' },
  row: { display:'grid', gridTemplateColumns:'1.5fr 2fr 1fr 1fr 1fr', padding:'13px 20px', borderBottom:'1px solid #f5f5f5', gap:'10px', alignItems:'center' },
  editBtn: { padding:'5px 12px', background:'#f0f0f0', border:'none', borderRadius:'6px', fontSize:'12px', cursor:'pointer' },
}