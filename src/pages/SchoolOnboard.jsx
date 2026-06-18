import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { countries, regionsByCountry, regionLabel } from '../data/locations'

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

export default function SchoolOnboard({ session, onLogout }) {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [form, setForm] = useState({
    manager_name: '', country: '', region: '', school_name: '', school_type: '',
  })

  const regions = form.country && regionsByCountry[form.country] ? regionsByCountry[form.country] : null

  function setField(key, value) {
    setForm(p => ({ ...p, [key]: value }))
  }

  async function submit() {
    if (!form.manager_name || !form.country || !form.region || !form.school_name) {
      return setError('Please fill in all required fields')
    }
    setSaving(true)
    setError('')
    const code = makeCode()

    const { error: dbErr } = await supabase.from('schools').insert([{
      school_name: form.school_name,
      country: form.country,
      region: form.region,
      school_type: form.school_type || null,
      manager_name: form.manager_name,
      join_code: code,
      manager_user_id: session.user.id,
    }])

    if (dbErr) { setError('Error: ' + dbErr.message); setSaving(false); return }

    await supabase.auth.updateUser({
      data: { school_name: form.school_name, country: form.country, region: form.region, join_code: code, onboarded: true }
    })

    setJoinCode(code)
    setStep(3)
    setSaving(false)
  }

  if (step === 3) return (
    <div style={{ minHeight: '100vh', background: '#f0f4f8', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div className="card" style={{ maxWidth: '460px', textAlign: 'center' }}>
        <div style={{ fontSize: '3.5rem', marginBottom: '16px' }}>🎉</div>
        <h2 style={{ marginBottom: '8px' }}>{form.school_name} is live!</h2>
        <p style={{ color: '#64748b', marginBottom: '28px', lineHeight: '1.7' }}>
          Share your join code with staff and learners — they enter it during sign-up to link to your school.
        </p>
        <div style={{ background: '#f8f4ff', border: '2px solid #c4b5fd', borderRadius: '14px', padding: '24px', marginBottom: '24px' }}>
          <p style={{ fontSize: '0.75rem', color: '#7c3aed', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '10px' }}>School join code</p>
          <div style={{ fontSize: '2.25rem', fontWeight: '700', letterSpacing: '0.25em', color: '#4c1d95', fontFamily: 'monospace' }}>{joinCode}</div>
          <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '8px' }}>Each school has a unique code</p>
        </div>
        <button onClick={() => { try { navigator.clipboard.writeText(joinCode) } catch(e){} }} style={{ background: '#f0f4f8', border: '1px solid #ddd', borderRadius: '8px', padding: '9px 22px', fontSize: '0.875rem', cursor: 'pointer', marginBottom: '12px' }}>
          📋 Copy code
        </button>
        <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => navigate('/app/dashboard')}>
          Go to Dashboard →
        </button>
      </div>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4f8', padding: '20px' }}>
      <div style={{ maxWidth: '540px', margin: '0 auto', paddingTop: '20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🏫</div>
          <h1 style={{ fontSize: '1.375rem', color: '#1a1a2e', marginBottom: '4px' }}>Set up your school</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Takes about 2 minutes. You only do this once.</p>
        </div>

        <div style={{ display: 'flex', gap: '4px', marginBottom: '24px' }}>
          {['School details', 'Confirm'].map((s, i) => (
            <div key={i} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ height: '4px', borderRadius: '2px', marginBottom: '6px', background: i < step ? '#7c3aed' : '#e2e8f0' }} />
              <div style={{ fontSize: '0.625rem', color: i === step - 1 ? '#7c3aed' : '#94a3b8', fontWeight: i === step - 1 ? '700' : '400' }}>{s}</div>
            </div>
          ))}
        </div>

        {error && <div style={{ background: '#fee2e2', color: '#dc2626', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.8125rem' }}>{error}</div>}

        {step === 1 && (
          <div className="card">
            <h2 style={{ marginBottom: '20px' }}>📍 School details</h2>

            <div className="form-group">
              <label>Your full name (administrator) *</label>
              <input value={form.manager_name} onChange={e => setField('manager_name', e.target.value)} placeholder="e.g. Dr. Sarah Okonkwo" />
            </div>

            <div className="form-group">
              <label>Country *</label>
              <select value={form.country} onChange={e => { setField('country', e.target.value); setField('region', '') }}>
                <option value="">-- Select country --</option>
                {countries.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label>{form.country ? (regionLabel[form.country] || regionLabel['default']) : 'Region / State / Province'} *</label>
              {regions ? (
                <select value={form.region} onChange={e => setField('region', e.target.value)} disabled={!form.country}>
                  <option value="">-- Select region --</option>
                  {regions.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              ) : (
                <input value={form.region} onChange={e => setField('region', e.target.value)} placeholder={form.country ? 'Enter your region / state / province' : 'Select country first'} disabled={!form.country} />
              )}
            </div>

            <div className="form-group">
              <label>School name *</label>
              <input value={form.school_name} onChange={e => setField('school_name', e.target.value)} placeholder="Full official school name" />
            </div>

            <div className="form-group">
              <label>School type</label>
              <select value={form.school_type} onChange={e => setField('school_type', e.target.value)}>
                <option value="">-- Select (optional) --</option>
                <option>Primary / Elementary</option>
                <option>Secondary / High School</option>
                <option>Combined (Primary + Secondary)</option>
                <option>Special needs school</option>
                <option>University / College</option>
                <option>Other</option>
              </select>
            </div>

            <button className="btn btn-primary" style={{ width: '100%' }}
              onClick={() => {
                if (!form.manager_name || !form.country || !form.region || !form.school_name) return setError('Please fill in all required fields')
                setError(''); setStep(2)
              }}>
              Next →
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="card">
            <h2 style={{ marginBottom: '20px' }}>✅ Confirm school details</h2>
            <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
              {[
                ['Administrator', form.manager_name],
                ['Country', form.country],
                ['Region', form.region],
                ['School', form.school_name],
                ['Type', form.school_type || '—'],
              ].map(([label, val]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid #e2e8f0', fontSize: '0.875rem' }}>
                  <span style={{ color: '#64748b' }}>{label}</span>
                  <span style={{ fontWeight: '500' }}>{val}</span>
                </div>
              ))}
            </div>
            <div style={{ background: '#ede9fe', border: '1px solid #c4b5fd', borderRadius: '10px', padding: '12px 14px', marginBottom: '20px', fontSize: '0.8125rem', color: '#5b21b6' }}>
              After submitting you'll receive a unique <strong>join code</strong> to share with your school community.
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(1)}>← Back</button>
              <button className="btn btn-primary" style={{ flex: 2 }} onClick={submit} disabled={saving}>
                {saving ? 'Registering…' : '🏫 Register school'}
              </button>
            </div>
          </div>
        )}

        <button onClick={onLogout} style={{ width: '100%', padding: '10px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.8125rem', marginTop: '8px' }}>
          Logout
        </button>
      </div>
    </div>
  )
}
