import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError('Invalid email or password. Please try again.')
      setLoading(false)
    } else {
      navigate('/')
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>PIMS</h1>
        <p style={styles.subtitle}>Pharmacy Inventory Management System</p>
        <p style={styles.hospital}>Ruharo Mission Hospital, Mbarara</p>

        <form onSubmit={handleLogin} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Email address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={styles.input}
              placeholder="your@email.com"
              required
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              style={styles.input}
              placeholder="••••••••"
              required
            />
          </div>

          {error && <p style={styles.error}>{error}</p>}

          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}

const styles = {
  container: { minHeight:'100vh', display:'flex', alignItems:'center', 
    justifyContent:'center', background:'#f5f5f5' },
  card: { background:'white', padding:'40px', borderRadius:'12px', 
    width:'100%', maxWidth:'400px', boxShadow:'0 2px 12px rgba(0,0,0,0.08)' },
  title: { fontSize:'28px', fontWeight:'700', color:'#1a5c3a', margin:'0 0 4px' },
  subtitle: { fontSize:'14px', color:'#555', margin:'0 0 2px' },
  hospital: { fontSize:'12px', color:'#888', margin:'0 0 28px' },
  form: { display:'flex', flexDirection:'column', gap:'16px' },
  field: { display:'flex', flexDirection:'column', gap:'6px' },
  label: { fontSize:'13px', fontWeight:'500', color:'#333' },
  input: { padding:'10px 14px', border:'1px solid #ddd', borderRadius:'8px', 
    fontSize:'14px', outline:'none' },
  error: { color:'#c0392b', fontSize:'13px', margin:'0' },
  button: { padding:'12px', background:'#1a5c3a', color:'white', border:'none',
    borderRadius:'8px', fontSize:'15px', fontWeight:'500', cursor:'pointer' }
}