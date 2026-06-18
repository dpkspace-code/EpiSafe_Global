import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'

export default function Landing() {
  const navigate = useNavigate()
  const [installPrompt, setInstallPrompt] = useState(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    const handler = (e) => { e.preventDefault(); setInstallPrompt(e) }
    window.addEventListener('beforeinstallprompt', handler)
    window.addEventListener('appinstalled', () => setInstalled(true))
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstall = async () => {
    if (!installPrompt) return
    installPrompt.prompt()
    const { outcome } = await installPrompt.userChoice
    if (outcome === 'accepted') setInstalled(true)
    setInstallPrompt(null)
  }

  const features = [
    { icon: '📋', title: 'Seizure Risk Screener', desc: 'Identify learners and staff at risk using a structured, evidence-based screening tool' },
    { icon: '👥', title: 'Learner & Staff Registry', desc: 'Secure records with personalised seizure action plans for every registered member' },
    { icon: '📖', title: 'Staff Education Guides', desc: 'Practical guides on seizure first aid, recognition, and emergency response' },
  ]

  const badges = [
    '🌍 Available worldwide',
    '🔒 Secure & confidential',
    '📱 Works on any device',
    '🆓 Free for all schools',
  ]

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at 20% 50%, #0f3460 0%, #0a0a1a 50%, #1a0a2e 100%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'flex-start', padding: '80px 20px 60px',
      textAlign: 'center', position: 'relative', overflow: 'hidden',
    }}>
      {/* Glow blobs */}
      <div style={{ position: 'absolute', top: '-100px', right: '-100px', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,0.2) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '-100px', left: '-100px', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(62,207,142,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />
      {/* Floating dots */}
      {[...Array(18)].map((_, i) => (
        <div key={i} style={{
          position: 'absolute', pointerEvents: 'none',
          left: `${5 + (i * 37) % 90}%`, top: `${5 + (i * 53) % 90}%`,
          width: `${2 + (i % 3)}px`, height: `${2 + (i % 3)}px`,
          borderRadius: '50%', opacity: 0.6,
          background: i % 2 === 0 ? 'rgba(124,58,237,0.8)' : 'rgba(62,207,142,0.6)',
        }} />
      ))}

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '880px' }}>
        {/* Logo */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{
            width: '90px', height: '90px', borderRadius: '22px', margin: '0 auto',
            background: 'linear-gradient(135deg, #7c3aed, #3ECF8E)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '2.5rem', boxShadow: '0 0 48px rgba(124,58,237,0.6)',
          }}>🧠</div>
        </div>

        <h1 style={{ color: 'white', fontSize: '2.75rem', fontWeight: '700', marginBottom: '10px', textShadow: '0 0 40px rgba(124,58,237,0.4)' }}>
          EpiSafe Global
        </h1>
        <div style={{ width: '72px', height: '3px', background: 'linear-gradient(90deg, #7c3aed, #3ECF8E)', borderRadius: '2px', margin: '0 auto 14px' }} />
        <p style={{ color: '#a78bfa', fontSize: '1.0625rem', marginBottom: '52px', fontWeight: '500', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
          Epilepsy Management for Schools — Worldwide
        </p>

        {/* Feature cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '48px' }}>
          {features.map((f, i) => (
            <div key={i} onClick={() => navigate('/login')}
              style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '16px', padding: '28px 20px', border: '1px solid rgba(124,58,237,0.3)', cursor: 'pointer', transition: 'border-color 0.2s, transform 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.7)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.3)'; e.currentTarget.style.transform = 'translateY(0)' }}>
              <div style={{ fontSize: '2.25rem', marginBottom: '12px' }}>{f.icon}</div>
              <h3 style={{ color: 'white', fontSize: '0.9375rem', marginBottom: '8px', fontWeight: '600' }}>{f.title}</h3>
              <p style={{ color: '#94a3b8', fontSize: '0.8125rem', lineHeight: '1.6' }}>{f.desc}</p>
            </div>
          ))}
        </div>

        {/* CTA */}
        <button onClick={() => navigate('/login')} style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', color: 'white', border: 'none', borderRadius: '14px', padding: '16px 56px', fontSize: '1.0625rem', fontWeight: '600', cursor: 'pointer', boxShadow: '0 0 32px rgba(124,58,237,0.45)', marginBottom: '16px' }}>
          Get Started →
        </button>

        {!installed && installPrompt && (
          <div style={{ marginBottom: '32px' }}>
            <button onClick={handleInstall} style={{ background: 'rgba(255,255,255,0.07)', color: 'white', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '12px', padding: '11px 28px', fontSize: '0.9375rem', fontWeight: '500', cursor: 'pointer' }}>
              📲 Install App
            </button>
            <p style={{ color: '#475569', fontSize: '0.75rem', marginTop: '6px' }}>Add to home screen for quick access</p>
          </div>
        )}
        {installed && <p style={{ color: '#3ECF8E', fontSize: '0.875rem', marginBottom: '32px' }}>✅ App installed!</p>}
        {!installPrompt && !installed && (
          <p style={{ color: '#475569', fontSize: '0.75rem', marginBottom: '32px' }}>
            To install: tap browser menu → <em>Add to Home Screen</em>
          </p>
        )}

        {/* Badges */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
          {badges.map((b, i) => (
            <div key={i} style={{ background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.35)', borderRadius: '20px', padding: '7px 16px', color: '#a78bfa', fontSize: '0.8125rem' }}>
              {b}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
