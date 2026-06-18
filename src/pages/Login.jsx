import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'

const staffTypes = ['Teacher', 'Support Staff', 'Attendant', 'Administrative Staff', 'Counsellor', 'Other']

export default function Login({ onLogin }) {
  const navigate = useNavigate()
  const [isSignUp, setIsSignUp] = useState(false)
  const [role, setRole] = useState('learner')
  const [staffType, setStaffType] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit() {
    if (!email || !password) return setError('Please enter email and password')
    if (isSignUp && role === 'staff' && !staffType) return setError('Please select your staff type')
    setLoading(true)
    setError('')

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: { data: { role, staff_type: role === 'staff' ? staffType : null } }
      })
      if (error) setError(error.message)
      else setError('Account created! Please log in.')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
      else onLogin()
    }
    setLoading(false)
  }

  const tab = (active) => ({
    flex: 1, padding: '8px', border: 'none', borderRadius: '6px', cursor: 'pointer',
    background: active ? 'white' : 'transparent',
    color: active ? '#1a1a2e' : '#888',
    fontWeight: active ? '500' : '400',
    boxShadow: active ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
  })

  const roleBtn = (r) => ({
    flex: 1, padding: '10px', borderRadius: '8px', cursor: 'pointer', border: 'none',
    background: role === r ? '#ede9fe' : '#f8f8f8',
    color: role === r ? '#6d28d9' : '#666',
    fontWeight: role === r ? '600' : '400',
    outline: role === r ? '2px solid #7c3aed' : '1px solid #e5e7eb',
    outlineOffset: '-1px',
  })

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4f8', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <button onClick={() => navigate('/')} style={{ position: 'fixed', top: '16px', left: '16px', background: 'white', border: '1px solid #ddd', borderRadius: '8px', padding: '6px 14px', fontSize: '0.8125rem', color: '#666', cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.07)' }}>
        ← Home
      </button>

      <div style={{ background: 'white', borderRadius: '20px', padding: '40px', width: '100%', maxWidth: '420px', boxShadow: '0 4px 24px rgba(0,0,0,0.09)' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ width: '60px', height: '60px', borderRadius: '15px', background: 'linear-gradient(135deg, #7c3aed, #3ECF8E)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', margin: '0 auto 14px', boxShadow: '0 4px 16px rgba(124,58,237,0.35)' }}>🧠</div>
          <h1 style={{ fontSize: '1.5rem', color: '#1a1a2e', marginBottom: '4px' }}>EpiSafe Global</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Epilepsy management for schools worldwide</p>
        </div>

        {/* Login / Sign up tabs */}
        <div style={{ display: 'flex', background: '#f0f4f8', borderRadius: '8px', padding: '4px', marginBottom: '24px' }}>
          <button onClick={() => setIsSignUp(false)} style={tab(!isSignUp)}>Login</button>
          <button onClick={() => setIsSignUp(true)} style={tab(isSignUp)}>Create Account</button>
        </div>

        {isSignUp && (
          <>
            <div className="form-group">
              <label>I am a</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => setRole('learner')} style={roleBtn('learner')}>🎒 Learner</button>
                <button onClick={() => setRole('staff')} style={roleBtn('staff')}>🧑‍🏫 Staff</button>
                <button onClick={() => setRole('manager')} style={roleBtn('manager')}>🏫 Manager</button>
              </div>
            </div>

            {role === 'staff' && (
              <div className="form-group">
                <label>Staff type *</label>
                <select value={staffType} onChange={e => setStaffType(e.target.value)}>
                  <option value="">-- Select --</option>
                  {staffTypes.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
            )}

            {role === 'manager' && (
              <div style={{ background: '#ede9fe', border: '1px solid #c4b5fd', borderRadius: '10px', padding: '12px 14px', marginBottom: '16px', fontSize: '0.8125rem', color: '#5b21b6' }}>
                🏫 After creating your account you'll register your school — country, region, school name — and receive a unique join code to share with your staff and learners.
              </div>
            )}
          </>
        )}

        {error && (
          <div style={{ padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.8125rem', background: error.includes('created') ? '#dcfce7' : '#fee2e2', color: error.includes('created') ? '#15803d' : '#dc2626' }}>
            {error}
          </div>
        )}

        <div className="form-group">
          <label>Email address</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
        </div>

        <button className="btn btn-primary" style={{ width: '100%', padding: '12px', marginTop: '4px' }} onClick={handleSubmit} disabled={loading}>
          {loading ? 'Please wait…' : isSignUp ? 'Create Account' : 'Login'}
        </button>

        <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '0.75rem', color: '#94a3b8' }}>
          EpiSafe Global — Supporting epilepsy awareness in schools worldwide
        </p>
      </div>
    </div>
  )
}
