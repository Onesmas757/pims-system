import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'

export default function Reports() {
  const [issuances, setIssuances] = useState([])
  const [medicines, setMedicines] = useState([])

  useEffect(() => {
    supabase.from('issuances')
      .select('*, medicines(medicine_name), ward_dept(ward_name)')
      .eq('status','approved').order('actioned_at', { ascending:false })
      .then(({ data }) => setIssuances(data || []))

    supabase.from('medicines').select('*').order('quantity_in_stock')
      .then(({ data }) => setMedicines(data || []))
  }, [])

  return (
    <div>
      <h1 style={{ fontSize:'22px', fontWeight:'600', margin:'0 0 24px' }}>Reports</h1>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'20px' }}>
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>📦 Issuance History</h2>
          {issuances.slice(0,10).map(iss => (
            <div key={iss.issuance_id} style={styles.row}>
              <div>
                <div style={{ fontWeight:'500', fontSize:'13px' }}>{iss.medicines?.medicine_name}</div>
                <div style={{ fontSize:'12px', color:'#888' }}>
                  {iss.quantity_issued} units → {iss.ward_dept?.ward_name}
                </div>
              </div>
              <div style={{ fontSize:'12px', color:'#aaa' }}>
                {iss.actioned_at ? new Date(iss.actioned_at).toLocaleDateString('en-GB') : '—'}
              </div>
            </div>
          ))}
          {issuances.length === 0 && <p style={styles.empty}>No approved issuances yet.</p>}
        </div>

        <div style={styles.card}>
          <h2 style={styles.cardTitle}>💊 Stock Levels</h2>
          {medicines.slice(0,10).map(med => (
            <div key={med.medicine_id} style={styles.row}>
              <div>
                <div style={{ fontWeight:'500', fontSize:'13px' }}>{med.medicine_name}</div>
                <div style={{ fontSize:'12px', color:'#888' }}>
                  Expires: {new Date(med.expiry_date).toLocaleDateString('en-GB')}
                </div>
              </div>
              <div style={{ fontSize:'13px', fontWeight:'600',
                color: med.quantity_in_stock === 0 ? '#dc2626' :
                       med.quantity_in_stock <= med.reorder_level ? '#d97706' : '#16a34a' }}>
                {med.quantity_in_stock} {med.unit_of_measure}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
const styles = {
  card: { background:'white', padding:'20px', borderRadius:'12px', border:'1px solid #eee' },
  cardTitle: { fontSize:'15px', fontWeight:'600', margin:'0 0 16px', color:'#222' },
  row: { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 0', borderBottom:'1px solid #f5f5f5' },
  empty: { color:'#aaa', fontSize:'13px', textAlign:'center', padding:'20px 0' },
}