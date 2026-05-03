import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

export default function AuditLog() {
  const [logs, setLogs] = useState([])

  useEffect(() => {
    supabase.from('audit_logs')
      .select('*, users(full_name, role)')
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data }) => setLogs(data || []))
  }, [])

  return (
    <div>
      <h1 style={{ fontSize:'22px', fontWeight:'600', margin:'0 0 8px' }}>Audit Log</h1>
      <p style={{ fontSize:'14px', color:'#888', margin:'0 0 24px' }}>
        Full record of every action taken in the system
      </p>

      <div style={{ background:'white', borderRadius:'12px', border:'1px solid #eee', overflow:'hidden' }}>
        <div style={styles.head}>
          <span>Date & Time</span><span>User</span><span>Role</span><span>Action</span>
        </div>
        {logs.length === 0 && <p style={{ padding:'40px', textAlign:'center', color:'#aaa' }}>No logs yet.</p>}
        {logs.map(log => (
          <div key={log.log_id} style={styles.row}>
            <span style={{ fontSize:'12px', color:'#888', fontFamily:'monospace' }}>
              {new Date(log.created_at).toLocaleString('en-GB')}
            </span>
            <span style={{ fontSize:'13px', fontWeight:'500' }}>{log.users?.full_name || 'System'}</span>
            <span style={{ fontSize:'12px', color:'#888' }}>{log.users?.role || '—'}</span>
            <span style={{ fontSize:'13px', color:'#333' }}>{log.action}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
const styles = {
  head: { display:'grid', gridTemplateColumns:'1.5fr 1.5fr 1fr 3fr', padding:'10px 20px', background:'#f9f9f9', fontSize:'12px', fontWeight:'500', color:'#888', gap:'10px' },
  row: { display:'grid', gridTemplateColumns:'1.5fr 1.5fr 1fr 3fr', padding:'12px 20px', borderBottom:'1px solid #f5f5f5', gap:'10px', alignItems:'center' },
}