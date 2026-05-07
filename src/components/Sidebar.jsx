import { NavLink, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const navItems = [
  { to: '/',           icon: '⚡', label: 'Dashboard' },
  { to: '/facturation',icon: '🧾', label: 'Facturation' },
  { to: '/dossiers',   icon: '📁', label: 'Dossiers', badge: '2' },
  { to: '/clients',    icon: '👥', label: 'Clients' },
  { to: '/prospects',  icon: '🎯', label: 'Prospects' },
  { to: '/mails',      icon: '✉️',  label: 'Modèles mails' },
]

const financeItems = [
  { to: '/finances',   icon: '📊', label: 'Vue finances' },
  { to: '/urssaf',     icon: '🏛️', label: 'Urssaf', badge: '!' },
]

export default function Sidebar({ userEmail }) {
  const navigate = useNavigate()

  async function logout() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  const initial = userEmail?.[0]?.toUpperCase() ?? 'A'

  return (
    <aside className="sidebar">
      <div className="logo">
        <div className="logo-name">MAPAS</div>
        <div className="logo-sub">ASHUNTER Pro</div>
      </div>

      <nav className="nav-section">
        <span className="nav-label">Principal</span>
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
            {item.badge && <span className="nav-badge">{item.badge}</span>}
          </NavLink>
        ))}

        <span className="nav-label">Finances</span>
        {financeItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
            {item.badge && <span className="nav-badge">{item.badge}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-card">
          <div className="avatar">{initial}</div>
          <div>
            <div className="user-name">ASHUNTER</div>
            <div className="user-role">Micro-entreprise</div>
          </div>
        </div>
        <button className="btn-logout" onClick={logout}>Se déconnecter</button>
      </div>
    </aside>
  )
}
