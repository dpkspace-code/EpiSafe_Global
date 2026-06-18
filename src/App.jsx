import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import Landing from './pages/Landing'
import Login from './pages/Login'
import SchoolOnboard from './pages/SchoolOnboard'
import SelfRegister from './pages/SelfRegister'
import StaffSelfRegister from './pages/StaffSelfRegister'
import Dashboard from './pages/Dashboard'
import './index.css'

function PlaceholderPage({ title, emoji }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '60px 20px', maxWidth: '500px', margin: '40px auto' }}>
      <div style={{ fontSize: '3rem', marginBottom: '16px' }}>{emoji}</div>
      <h2 style={{ color: '#1a1a2e', marginBottom: '8px' }}>{title}</h2>
      <p style={{ color: '#94a3b8' }}>Coming in the next phase of development.</p>
    </div>
  )
}

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [userRole, setUserRole] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) setUserRole(session.user.user_metadata?.role || 'learner')
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) setUserRole(session.user.user_metadata?.role || 'learner')
      else setUserRole(null)
    })
    return () => subscription.unsubscribe()
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    setSession(null)
    setUserRole(null)
  }

  function handleLogin() {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUserRole(session?.user?.user_metadata?.role || 'learner')
    })
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: '#94a3b8' }}>
      Loading…
    </div>
  )

  const managerNeedsOnboarding = session && userRole === 'manager' && !session.user.user_metadata?.onboarded

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={session ? <Navigate to="/app" replace /> : <Landing />} />
        <Route path="/login" element={session ? <Navigate to="/app" replace /> : <Login onLogin={handleLogin} />} />
        <Route path="/onboard" element={
          !session ? <Navigate to="/login" replace /> :
          userRole !== 'manager' ? <Navigate to="/app" replace /> :
          <SchoolOnboard session={session} onLogout={handleLogout} />
        } />
        <Route path="/register" element={
          !session ? <Navigate to="/login" replace /> :
          userRole === 'learner' ? <SelfRegister session={session} onLogout={handleLogout} /> :
          userRole === 'staff' ? <StaffSelfRegister session={session} onLogout={handleLogout} /> :
          <Navigate to="/app" replace />
        } />
        <Route path="/app/*" element={
          !session ? <Navigate to="/login" replace /> :
          (userRole === 'learner' || userRole === 'staff') ? <Navigate to="/register" replace /> :
          managerNeedsOnboarding ? <Navigate to="/onboard" replace /> :
          <ManagerLayout session={session} onLogout={handleLogout} />
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

function ManagerLayout({ session, onLogout }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const schoolName = session?.user?.user_metadata?.school_name || 'EpiSafe Global'

  const navItems = [
    { label: '📊 Dashboard', to: '/app/dashboard' },
    { label: '📋 Screener', to: '/app/screener' },
    null,
    { label: '🎒 Learner Registry', to: '/app/learners' },
    { label: '⏳ Learner Pending', to: '/app/learners-pending' },
    null,
    { label: '🧑‍🏫 Staff Registry', to: '/app/staff' },
    { label: '⏳ Staff Pending', to: '/app/staff-pending' },
    null,
    { label: '📖 Guides', to: '/app/guides' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      <div style={{ background: '#1a0a2e', padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, borderBottom: '1px solid rgba(124,58,237,0.3)', zIndex: 100 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, #7c3aed, #3ECF8E)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.125rem', flexShrink: 0 }}>🧠</div>
          <div>
            <div style={{ color: 'white', fontWeight: '600', fontSize: '0.9375rem', lineHeight: 1.2 }}>EpiSafe Global</div>
            <div style={{ color: '#7c3aed', fontSize: '0.6875rem', lineHeight: 1.2 }}>{schoolName}</div>
          </div>
        </div>
        <button onClick={() => setMenuOpen(!menuOpen)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.4rem', cursor: 'pointer', padding: '4px 8px' }}>
          {menuOpen ? '✕' : '☰'}
        </button>
      </div>

      {menuOpen && (
        <div style={{ position: 'absolute', top: '53px', left: 0, right: 0, background: '#1a0a2e', zIndex: 200, borderBottom: '1px solid rgba(124,58,237,0.3)', padding: '8px 0', boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
          {navItems.map((item, i) => {
            if (!item) return <div key={i} style={{ height: '1px', background: 'rgba(124,58,237,0.2)', margin: '4px 12px' }} />
            return (
              <Link key={i} to={item.to} onClick={() => setMenuOpen(false)}
                style={{ display: 'block', padding: '10px 20px', fontSize: '0.9375rem', textDecoration: 'none', color: location.pathname === item.to ? '#a78bfa' : '#cbd5e1', background: location.pathname === item.to ? 'rgba(124,58,237,0.12)' : 'none' }}>
                {item.label}
              </Link>
            )
          })}
          <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(124,58,237,0.2)', marginTop: '4px' }}>
            <div style={{ fontSize: '0.6875rem', color: '#64748b', marginBottom: '8px' }}>👤 {session.user.email}</div>
            <button onClick={() => { onLogout(); setMenuOpen(false) }} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '0.875rem', padding: 0 }}>
              🚪 Logout
            </button>
          </div>
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', background: '#f0f4f8', padding: '16px' }}>
        <Routes>
          <Route path="dashboard" element={<Dashboard session={session} />} />
          <Route path="screener" element={<PlaceholderPage title="Screener" emoji="📋" />} />
          <Route path="learners" element={<PlaceholderPage title="Learner Registry" emoji="🎒" />} />
          <Route path="learners-pending" element={<PlaceholderPage title="Learner Approvals" emoji="⏳" />} />
          <Route path="staff" element={<PlaceholderPage title="Staff Registry" emoji="🧑‍🏫" />} />
          <Route path="staff-pending" element={<PlaceholderPage title="Staff Approvals" emoji="⏳" />} />
          <Route path="guides" element={<PlaceholderPage title="Staff Guides" emoji="📖" />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Routes>
      </div>
    </div>
  )
}

export default App
