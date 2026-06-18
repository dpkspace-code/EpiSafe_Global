import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { countries, regionsByCountry, regionLabel, departments } from '../data/locations'
import { hasPreloadedSchools, getPreloadedSchools } from '../data/schools'

const seizureTypes = [
  { value: 'Tonic-clonic (Grand mal)', desc: 'Body stiffens then jerks — may fall and lose consciousness' },
  { value: 'Absence', desc: 'Brief blank stares, appears unresponsive for a few seconds' },
  { value: 'Focal (Partial)', desc: 'Affects one part of body, may stay conscious but feel confused' },
  { value: 'Atonic (Drop attack)', desc: 'Sudden loss of muscle tone and falls without warning' },
  { value: 'Myoclonic', desc: 'Sudden brief muscle jerks, often in the arms' },
  { value: 'Unknown / Not yet diagnosed', desc: 'Seizure type not yet confirmed by a doctor' },
]
const medications = [
  'Sodium Valproate (Epilim)','Carbamazepine (Tegretol)','Lamotrigine (Lamictal)',
  'Levetiracetam (Keppra)','Phenobarbitone','Clonazepam (Rivotril)',
  'Multiple medications','No medication','Unknown',
]
const staffTypes = ['Teacher','Support Staff','Attendant','Administrative Staff','Counsellor','Other']
const screeningQuestions = [
  { id: 'sq1', text: 'Have you ever had a seizure or convulsion as an adult?', options: ['Never','Once','2-5 times','More than 5 times'], weights: [0,3,5,7] },
  { id: 'sq2', text: 'Have you been diagnosed with epilepsy by a doctor?', options: ['No','Under investigation','Yes — recently','Yes — long standing'], weights: [0,3,5,6] },
  { id: 'sq3', text: 'Does any parent or sibling have epilepsy?', options: ['No','Not sure','Yes — one relative','Yes — more than one'], weights: [0,1,3,5] },
  { id: 'sq4', text: 'Have you had a significant head injury, stroke, or brain surgery?', options: ['No','Minor injury','Significant injury','Stroke / brain surgery'], weights: [0,1,4,6] },
  { id: 'sq5', text: 'Do you experience blank staring, confusion, or "zoning out" episodes?', options: ['Never','Rarely','Sometimes','Frequently'], weights: [0,2,4,6] },
  { id: 'sq6', text: 'Are you currently on anti-epileptic or anti-seizure medication?', options: ['No','Yes — controls well','Yes — still having seizures','Was on medication, stopped'], weights: [0,2,5,6] },
  { id: 'sq7', text: 'Have you ever had a seizure while at work or driving?', options: ['Never','Once','More than once'], weights: [0,4,7] },
  { id: 'sq8', text: 'How would you describe your sleep quality?', options: ['Generally good','Occasionally disrupted','Frequently disrupted','Severely disrupted'], weights: [0,1,3,5] },
  { id: 'sq9', text: 'How would you rate your current stress levels?', options: ['Low','Moderate','High','Very high / overwhelming'], weights: [0,1,3,5] },
  { id: 'sq10', text: 'Do you have other neurological or chronic medical conditions?', options: ['No','Not sure','Yes — managed','Yes — unmanaged'], weights: [0,1,3,5] },
]
const maxScore = screeningQuestions.reduce((s, q) => s + Math.max(...q.weights), 0)
function calcRisk(answers) {
  const score = Object.values(answers).reduce((s, a) => s + (a.weight || 0), 0)
  const pct = (score / maxScore) * 100
  if (pct >= 50) return { level: 'High', score }
  if (pct >= 25) return { level: 'Moderate', score }
  if (pct >= 10) return { level: 'Low-Moderate', score }
  return { level: 'Low', score }
}
const riskColors = { High: '#dc2626', Moderate: '#d97706', 'Low-Moderate': '#ca8a04', Low: '#16a34a' }
const riskEmojis = { High: '🔴', Moderate: '🟠', 'Low-Moderate': '🟡', Low: '🟢' }

export default function StaffSelfRegister({ session, onLogout }) {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [joinCodeLookup, setJoinCodeLookup] = useState({ loading: false, found: false, error: '' })
  const [form, setForm] = useState({
    full_name: '', staff_type: session?.user?.user_metadata?.staff_type || '', department: '',
    country: '', region: '', school: '',
    has_seizures: '', seizure_type: '', medication: '',
    emergency_contact_name: '', emergency_contact_phone: '', emergency_contact_email: '',
  })

  const f = (k, v) => setForm(p => ({ ...p, [k]: v }))
  const selectedSeizure = seizureTypes.find(s => s.value === form.seizure_type)
  const screeningComplete = screeningQuestions.every(q => answers[q.id] !== undefined)
  const regions = form.country && regionsByCountry[form.country] ? regionsByCountry[form.country] : null
  const schoolList = form.country && form.region && hasPreloadedSchools(form.country, form.region)
    ? getPreloadedSchools(form.country, form.region) : null

  async function lookupJoinCode() {
    if (!joinCode.trim()) return
    setJoinCodeLookup({ loading: true, found: false, error: '' })
    const { data, error } = await supabase
      .from('schools')
      .select('school_name, country, region')
      .eq('join_code', joinCode.trim().toUpperCase())
      .single()
    if (error || !data) {
      setJoinCodeLookup({ loading: false, found: false, error: 'Join code not found. Please check with your school manager.' })
    } else {
      setForm(p => ({ ...p, school: data.school_name, country: data.country, region: data.region }))
      setJoinCodeLookup({ loading: false, found: true, error: '' })
    }
  }

  async function submit() {
    if (!form.full_name) return setError('Please enter your full name')
    if (!form.staff_type) return setError('Please select your staff type')
    setSaving(true)
    const { level, score } = calcRisk(answers)
    const { error: dbErr } = await supabase.from('staff_registry').insert([{
      ...form, user_id: session.user.id, risk_level: level, risk_score: score, status: 'pending',
    }])
    if (dbErr) setError('Error: ' + dbErr.message)
    else setSubmitted(true)
    setSaving(false)
  }

  const steps = ['Personal', 'Medical', 'Screening', 'Emergency']

  if (submitted) {
    const { level } = calcRisk(answers)
    return (
      <div style={{ minHeight: '100vh', background: '#f0f4f8', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <div className="card" style={{ maxWidth: '460px', textAlign: 'center' }}>
          <div style={{ fontSize: '3.5rem', marginBottom: '16px' }}>✅</div>
          <h2 style={{ marginBottom: '10px' }}>Registration complete!</h2>
          <p style={{ color: '#64748b', lineHeight: '1.7', marginBottom: '20px' }}>Your information has been submitted securely to the school health team.</p>
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px', marginBottom: '20px' }}>
            <p style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>Epilepsy vulnerability level</p>
            <div style={{ fontSize: '1.75rem', marginBottom: '6px' }}>{riskEmojis[level]}</div>
            <p style={{ fontSize: '1rem', color: riskColors[level], fontWeight: '700' }}>{level}</p>
            {level !== 'Low' && <p style={{ fontSize: '0.8125rem', color: riskColors[level], marginTop: '4px' }}>The health team will follow up with you shortly.</p>}
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => navigate('/guides')}>📖 Guides</button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={onLogout}>Done</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4f8', padding: '60px 16px 32px' }}>
      <button onClick={() => { onLogout(); navigate('/') }} style={{ position: 'fixed', top: '14px', left: '14px', background: 'white', border: '1px solid #ddd', borderRadius: '8px', padding: '6px 12px', fontSize: '0.8125rem', color: '#666', cursor: 'pointer', zIndex: 999 }}>← Home</button>
      <button onClick={() => navigate('/guides')} style={{ position: 'fixed', top: '14px', right: '14px', background: 'white', border: '1px solid #ddd', borderRadius: '8px', padding: '6px 12px', fontSize: '0.8125rem', color: '#666', cursor: 'pointer', zIndex: 999 }}>📖 Guides</button>

      <div style={{ maxWidth: '580px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ fontSize: '2rem', marginBottom: '4px' }}>🧑‍🏫</div>
          <h1 style={{ fontSize: '1.25rem', color: '#1a1a2e', marginBottom: '2px' }}>Staff Registration</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.8125rem' }}>Your information is confidential and secure</p>
        </div>

        <div style={{ display: 'flex', gap: '4px', marginBottom: '20px' }}>
          {steps.map((s, i) => (
            <div key={i} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ height: '4px', borderRadius: '2px', marginBottom: '5px', background: i < step ? '#7c3aed' : i === step - 1 ? '#7c3aed' : '#e2e8f0' }} />
              <div style={{ fontSize: '0.5625rem', color: i === step - 1 ? '#7c3aed' : '#94a3b8', fontWeight: i === step - 1 ? '700' : '400' }}>{s}</div>
            </div>
          ))}
        </div>

        {error && <div style={{ background: '#fee2e2', color: '#dc2626', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '0.8125rem' }}>{error}</div>}

        {step === 1 && (
          <div className="card">
            <h2 style={{ marginBottom: '16px' }}>👤 Personal details</h2>

            {/* Join code lookup */}
            <div style={{ background: '#f8f4ff', border: '1px solid #c4b5fd', borderRadius: '10px', padding: '14px', marginBottom: '20px' }}>
              <p style={{ fontSize: '0.8125rem', fontWeight: '600', color: '#5b21b6', marginBottom: '8px' }}>🔑 Have a school join code?</p>
              <p style={{ fontSize: '0.75rem', color: '#7c3aed', marginBottom: '10px' }}>Enter it to auto-fill your school details.</p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  value={joinCode}
                  onChange={e => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="e.g. H4KJ9TXR"
                  style={{ flex: 1, padding: '8px 12px', border: '1px solid #c4b5fd', borderRadius: '8px', fontSize: '0.9375rem', fontFamily: 'monospace', letterSpacing: '0.1em', outline: 'none' }}
                  maxLength={8}
                />
                <button onClick={lookupJoinCode} disabled={joinCodeLookup.loading || !joinCode.trim()}
                  style={{ background: '#7c3aed', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', fontSize: '0.8125rem', cursor: 'pointer', fontWeight: '500' }}>
                  {joinCodeLookup.loading ? '…' : 'Find'}
                </button>
              </div>
              {joinCodeLookup.found && (
                <div style={{ marginTop: '8px', fontSize: '0.8125rem', color: '#15803d', background: '#dcfce7', borderRadius: '6px', padding: '8px 10px' }}>
                  ✅ Found: <strong>{form.school}</strong> — {form.region}, {form.country}
                </div>
              )}
              {joinCodeLookup.error && (
                <div style={{ marginTop: '8px', fontSize: '0.8125rem', color: '#dc2626' }}>{joinCodeLookup.error}</div>
              )}
            </div>

            <div className="form-group">
              <label>Full name *</label>
              <input value={form.full_name} onChange={e => f('full_name', e.target.value)} placeholder="Your full name" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
              <div className="form-group">
                <label>Staff type *</label>
                <select value={form.staff_type} onChange={e => f('staff_type', e.target.value)}>
                  <option value="">-- Select --</option>
                  {staffTypes.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Department (optional)</label>
                <select value={form.department} onChange={e => f('department', e.target.value)}>
                  <option value="">-- Select --</option>
                  {departments.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Country</label>
              <select value={form.country} onChange={e => { f('country', e.target.value); f('region', ''); f('school', '') }}>
                <option value="">-- Select country --</option>
                {countries.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>{form.country ? (regionLabel[form.country] || regionLabel['default']) : 'Region / State / Province'}</label>
              {regions ? (
                <select value={form.region} onChange={e => { f('region', e.target.value); f('school', '') }} disabled={!form.country}>
                  <option value="">-- Select --</option>
                  {regions.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              ) : (
                <input value={form.region} onChange={e => { f('region', e.target.value); f('school', '') }} placeholder={form.country ? 'Enter your region / state / province' : 'Select country first'} disabled={!form.country} />
              )}
            </div>
            <div className="form-group">
              <label>School name</label>
              {schoolList ? (
                <select value={form.school} onChange={e => f('school', e.target.value)} disabled={!form.region}>
                  <option value="">-- Select school --</option>
                  {schoolList.map(s => <option key={s} value={s}>{s}</option>)}
                  <option value="Other">Other (not listed)</option>
                </select>
              ) : (
                <input value={form.school} onChange={e => f('school', e.target.value)} placeholder="Enter your school name" />
              )}
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }}
              onClick={() => { if (!form.full_name || !form.staff_type) return setError('Please enter name and staff type'); setError(''); setStep(2) }}>
              Next →
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="card">
            <h2 style={{ marginBottom: '16px' }}>🏥 Medical information</h2>
            <div className="form-group">
              <label>Have you ever experienced a seizure?</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                {['No','Yes'].map(v => (
                  <button key={v} onClick={() => { f('has_seizures', v); if (v === 'No') { f('seizure_type', ''); f('medication', '') } }}
                    style={{ flex: 1, padding: '10px', borderRadius: '8px', cursor: 'pointer', border: 'none', background: form.has_seizures === v ? '#ede9fe' : '#f8f8f8', color: form.has_seizures === v ? '#6d28d9' : '#666', fontWeight: form.has_seizures === v ? '600' : '400', outline: form.has_seizures === v ? '2px solid #7c3aed' : '1px solid #e5e7eb', outlineOffset: '-1px' }}>
                    {v}
                  </button>
                ))}
              </div>
            </div>
            {form.has_seizures === 'Yes' && (
              <>
                <div className="form-group">
                  <label>Seizure type</label>
                  <select value={form.seizure_type} onChange={e => f('seizure_type', e.target.value)}>
                    <option value="">-- Select --</option>
                    {seizureTypes.map(s => <option key={s.value} value={s.value}>{s.value}</option>)}
                  </select>
                  {selectedSeizure && <div style={{ background: '#ede9fe', padding: '8px 12px', borderRadius: '6px', fontSize: '0.8125rem', color: '#5b21b6', marginTop: '6px' }}>ℹ️ {selectedSeizure.desc}</div>}
                </div>
                <div className="form-group">
                  <label>Current medication</label>
                  <select value={form.medication} onChange={e => f('medication', e.target.value)}>
                    <option value="">-- Select --</option>
                    {medications.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
              </>
            )}
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(1)}>← Back</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => { if (!form.has_seizures) return setError('Please answer the seizure question'); setError(''); setStep(3) }}>Next →</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="card">
            <h2 style={{ marginBottom: '4px' }}>📋 Health screening</h2>
            <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '16px' }}>Answer honestly — this helps the health team support you appropriately.</p>
            {screeningQuestions.map((q, i) => (
              <div key={q.id} style={{ marginBottom: '12px', padding: '12px', borderRadius: '8px', background: answers[q.id] !== undefined ? '#faf8ff' : '#f8fafc', border: `1px solid ${answers[q.id] !== undefined ? '#c4b5fd' : '#e2e8f0'}` }}>
                <p style={{ fontSize: '0.8125rem', fontWeight: '500', marginBottom: '8px' }}>{i + 1}. {q.text}</p>
                <select value={answers[q.id]?.index ?? ''} onChange={e => { const idx = +e.target.value; setAnswers(p => ({ ...p, [q.id]: { index: idx, weight: q.weights[idx] } })) }} style={{ marginBottom: 0 }}>
                  <option value="">-- Select --</option>
                  {q.options.map((o, oi) => <option key={oi} value={oi}>{o}</option>)}
                </select>
              </div>
            ))}
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(2)}>← Back</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => { if (!screeningComplete) return setError('Please answer all questions'); setError(''); setStep(4) }}>Next →</button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="card">
            <h2 style={{ marginBottom: '16px' }}>🆘 Emergency contact</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
              <div className="form-group">
                <label>Contact name</label>
                <input value={form.emergency_contact_name} onChange={e => f('emergency_contact_name', e.target.value)} placeholder="Full name" />
              </div>
              <div className="form-group">
                <label>Phone number</label>
                <input value={form.emergency_contact_phone} onChange={e => f('emergency_contact_phone', e.target.value)} placeholder="Phone number" />
              </div>
              <div className="form-group" style={{ gridColumn: '1/-1' }}>
                <label>Email (optional)</label>
                <input type="email" value={form.emergency_contact_email} onChange={e => f('emergency_contact_email', e.target.value)} placeholder="contact@example.com" />
              </div>
            </div>
            <div style={{ background: '#dcfce7', border: '1px solid #86efac', borderRadius: '10px', padding: '12px', marginBottom: '16px', fontSize: '0.8125rem', color: '#15803d' }}>
              ✅ By submitting you confirm the information is accurate and consent to it being stored securely by your school health team.
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(3)}>← Back</button>
              <button className="btn btn-primary" style={{ flex: 2 }} onClick={submit} disabled={saving}>
                {saving ? 'Submitting…' : '✅ Submit registration'}
              </button>
            </div>
          </div>
        )}

        <button onClick={onLogout} style={{ width: '100%', padding: '10px', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '0.8125rem', marginTop: '4px' }}>Logout</button>
      </div>
    </div>
  )
}
