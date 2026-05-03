import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function Alerts() {
  const { user } = useAuth()
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    generateAndFetchAlerts()
  }, [])

  async function generateAndFetchAlerts() {
    // Automatically generate alerts based on current stock state
    const today = new Date()
    const in30Days = new Date()
    in30Days.setDate(today.getDate() + 30)

    const { data: medicines } = await supabase.from('medicines').select('*')

    for (const med of (medicines || [])) {
      const daysLeft = Math.floor((new Date(med.expiry_date) - today) / 86400000)

      // Check for existing active alert of this type
      const checkExisting = async (type) => {
        const { data } = await supabase.from('stock_alerts')
          .select('alert_id').eq('medicine_id', med.medicine_id)
          .eq('alert_type', type).eq('status', 'ACTIVE')
        return data?.length > 0
      }

      if (daysLeft < 0 && !(await checkExisting('EXPIRED'))) {
        await supabase.from('stock_alerts').insert([{
          medicine_id: med.medicine_id, alert_type: 'EXPIRED',
          alert_date: today.toISOString().split('T')[0], status: 'ACTIVE'
        }])
      } else if (daysLeft >= 0 && daysLeft <= 30 && !(await checkExisting('EXPIRY'))) {
        await supabase.from('stock_alerts').insert([{
          medicine_id: med.medicine_id, alert_type: 'EXPIRY',
          alert_date: today.toISOString().split('T')[0], status: 'ACTIVE'
        }])
      }

      if (med.quantity_in_stock <= med.reorder_level && med.quantity_in_stock > 0 && !(await checkExisting('LOW_STOCK'))) {
        await supabase.from('stock_alerts').insert([{
          medicine_id: med.medicine_id, alert_type: 'LOW_STOCK',
          alert_date: today.toISOString().split('T')[0], status: 'ACTIVE'
        }])
      }
    }

    fetchAlerts()
  }

  async function fetchAlerts() {
    const { data } = await supabase
      .from('stock_alerts')
      .select('*, medicines(medicine_name, quantity_in_stock, expiry_date, unit_of_measure, reorder_level)')
      .eq('status', 'ACTIVE')
      .order('created_at', { ascending: false })
    setAlerts(data || [])
    setLoading(false)
  }

  async function resolveAlert(alertId) {
    await supabase.from('stock_alerts').update({ status: 'RESOLVED' }).eq('alert_id', alertId)
    await supabase.from('audit_logs').insert([{
      user_id: user.id, action: 'Resolved stock alert', entity_type: 'stock_alert', entity_id: alertId
    }])
    fetchAlerts()
  }

  const alertConfig = {
    EXPIRED:   { color:'#dc2626', bg:'#fef2f2', border:'#fecaca', icon:'💀', label:'Expired' },
    EXPIRY:    { color:'#d97706', bg:'#fffbeb', border:'#fed7aa', icon:'⏰', label:'Expiring Soon' },
    LOW_STOCK: { color:'#7c3aed', bg:'#f5f3ff', border:'#ddd6fe', icon:'📉', label:'Low Stock' },
  }

  return (
    <div>
      <div style={{ marginBottom:'28px' }}>
        <h1 style={{ fontSize:'22px', fontWeight:'600', margin:'0 0 4px' }}>Alerts</h1>
        <p style={{ fontSize:'14px', color:'#888', margin:0 }}>
          {alerts.length} active alert{alerts.length !== 1 ? 's' : ''} require your attention
        </p>
      </div>

      {loading && <p style={{ color:'#888' }}>Loading alerts...</p>}

      {!loading && alerts.length === 0 && (
        <div style={styles.empty}>
          <div style={{ fontSize:'40px', marginBottom:'12px' }}>✅</div>
          <div style={{ fontWeight:'500', color:'#555' }}>All clear — no active alerts</div>
          <div style={{ fontSize:'13px', color:'#aaa', marginTop:'4px' }}>All medicines are in good standing</div>
        </div>
      )}

      <div style={styles.alertsList}>
        {alerts.map(alert => {
          const cfg = alertConfig[alert.alert_type]
          const med = alert.medicines
          const daysLeft = Math.floor((new Date(med?.expiry_date) - new Date()) / 86400000)
          return (
            <div key={alert.alert_id}
              style={{ ...styles.alertCard, background: cfg.bg, borderColor: cfg.border }}>
              <div style={styles.alertLeft}>
                <span style={{ fontSize:'24px' }}>{cfg.icon}</span>
                <div>
                  <div style={{ ...styles.alertType, color: cfg.color }}>{cfg.label}</div>
                  <div style={styles.alertMed}>{med?.medicine_name}</div>
                  <div style={styles.alertDetails}>
                    {alert.alert_type === 'LOW_STOCK' && 
                      `${med?.quantity_in_stock} ${med?.unit_of_measure} remaining (reorder level: ${med?.reorder_level})`}
                    {alert.alert_type === 'EXPIRY' && 
                      `Expires in ${daysLeft} day${daysLeft !== 1 ? 's' : ''} — ${new Date(med?.expiry_date).toLocaleDateString('en-GB')}`}
                    {alert.alert_type === 'EXPIRED' && 
                      `Expired on ${new Date(med?.expiry_date).toLocaleDateString('en-GB')} — remove from stock`}
                  </div>
                  <div style={styles.alertDate}>
                    Alert raised: {new Date(alert.created_at).toLocaleDateString('en-GB')}
                  </div>
                </div>
              </div>
              <button onClick={() => resolveAlert(alert.alert_id)} style={styles.resolveBtn}>
                Mark Resolved
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const styles = {
  empty: { textAlign:'center', padding:'60px', background:'white', borderRadius:'12px', border:'1px solid #eee' },
  alertsList: { display:'flex', flexDirection:'column', gap:'12px' },
  alertCard: { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'20px 24px', borderRadius:'12px', border:'1px solid' },
  alertLeft: { display:'flex', alignItems:'flex-start', gap:'16px' },
  alertType: { fontSize:'11px', fontWeight:'600', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:'4px' },
  alertMed: { fontSize:'16px', fontWeight:'600', color:'#111', marginBottom:'4px' },
  alertDetails: { fontSize:'13px', color:'#555', marginBottom:'4px' },
  alertDate: { fontSize:'11px', color:'#aaa' },
  resolveBtn: { padding:'8px 16px', background:'white', border:'1px solid #ddd', borderRadius:'8px', fontSize:'13px', cursor:'pointer', fontWeight:'500', whiteSpace:'nowrap' },
}