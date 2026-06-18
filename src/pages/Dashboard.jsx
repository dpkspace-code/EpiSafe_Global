import { useState, useEffect } from 'react'
import { supabase } from '../supabase'

export default function Dashboard({ session }) {
  const [stats, setStats] = useState({ learners: 0, staff: 0, highRisk: 0, pendingLearners: 0, pendingStaff: 0 })
  const [loading, setLoading] = useState(true)
  const schoolName = session?.user?.user_metadata?.school_name || 'Your School'
  const country = session?.user?.user_metadata?.country || ''
  const joinCode = session?.user?.user_metadata?.join_code || ''

  useEffect(() => { fetchStats() }, [])

  async function fetchStats() {
    const [
      { count: learners },
      { count: staff },
      { count: highRisk },
      { count: pendingLearners },
      { count: pendingStaff },
    ] = await Promise.all([
      supabase.from('learners').select('*', { count: 'exact', head: true }),
      supabase.from('staff_registry').select('*', { count: 'exact', head: true }),
      supabase.from('learners').select('*', { count: 'exact', head: true }).in('risk_level', ['High', 'Moderate']),
      supabase.from('learners').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('staff_registry').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    ])
    setStats({ learners: learners || 0, staff: staff || 0, highRisk: highRisk || 0, pendingLearners: pendingLearners || 0, pendingStaff: pendingStaff || 0 })
    setLoading(false)
  }

  const statCards = [
    { label: 'Registered Learners', value: stats.learners, icon: '🎒', color: '#7c3aed' },
    { label: 'Registered Staff', value: stats.staff, icon: '🧑‍🏫', color: '#0ea5e9' },
    { label: 'High / Moderate Risk', value: stats.highRisk, icon: '⚠️', color: '#dc2626' },
    { label: 'Learners Pending', value: stats.pendingLearners, icon: '⏳', color: '#d97706' },
    { label: 'Staff Pending', value: stats.pendingStaff, icon: '⏳', color: '#d97706' },
  ]

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto' }}>
      {/* School header */}
      <div className="card" style={{ background: 'linear-gradient(135deg, #1a0a2e, #0f3460)', color: 'white', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <p style={{ fontSize: '0.75rem', color: '#a78bfa', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '6px' }}>Manager Dashboard</p>
            <h2 style={{ color: 'white', fontSize: '1.375rem', marginBottom: '4px' }}>{schoolName}</h2>
            {country && <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>🌍 {country}</p>}
          </div>
          {joinCode && (
            <div style={{ background: 'rgba(124,58,237,0.25)', border: '1px solid rgba(124,58,237,0.5)', borderRadius: '10px', padding: '10px 16px', textAlign: 'center' }}>
              <p style={{ fontSize: '0.625rem', color: '#a78bfa', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '4px' }}>Join code</p>
              <div style={{ fontFamily: 'monospace', fontSize: '1.125rem', fontWeight: '700', letterSpacing: '0.2em', color: '#e9d5ff' }}>{joinCode}</div>
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      {loading ? (
        <p style={{ color: '#94a3b8', textAlign: 'center', padding: '40px' }}>Loading stats…</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '20px' }}>
          {statCards.map((c, i) => (
            <div key={i} className="card" style={{ textAlign: 'center', padding: '20px 16px' }}>
              <div style={{ fontSize: '1.75rem', marginBottom: '8px' }}>{c.icon}</div>
              <div style={{ fontSize: '2rem', fontWeight: '700', color: c.color, marginBottom: '4px' }}>{c.value}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{c.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* About */}
      <div className="card">
        <h3 style={{ marginBottom: '12px' }}>About EpiSafe Global</h3>
        <p style={{ color: '#64748b', lineHeight: '1.7', fontSize: '0.9375rem' }}>
          EpiSafe Global helps schools worldwide identify learners and staff members at risk of seizures, maintain a secure epilepsy registry, and ensure all staff are equipped to respond effectively in an emergency. It is free, confidential, and works on any device.
        </p>
      </div>
    </div>
  )
}
