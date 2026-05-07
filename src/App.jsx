import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet, useOutletContext } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Layout      from './components/Layout'
import Login       from './pages/Login'
import Dashboard   from './pages/Dashboard'
import Facturation from './pages/Facturation'
import Dossiers    from './pages/Dossiers'
import Clients     from './pages/Clients'
import Mails       from './pages/Mails'
import Finances    from './pages/Finances'
import Urssaf      from './pages/Urssaf'
import Prospects   from './pages/Prospects'

// Vérifie la session Supabase — redirige vers /login si non connecté
function AuthGuard() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  if (session === undefined) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div className="loading">Chargement…</div>
      </div>
    )
  }

  if (!session) return <Navigate to="/login" replace />

  return <Outlet context={{ userEmail: session.user.email }} />
}

function LayoutWithContext() {
  const { userEmail } = useOutletContext()
  return <Layout userEmail={userEmail} />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<AuthGuard />}>
          <Route element={<LayoutWithContext />}>
            <Route index element={<Dashboard />} />
            <Route path="facturation" element={<Facturation />} />
            <Route path="dossiers"    element={<Dossiers />} />
            <Route path="clients"     element={<Clients />} />
            <Route path="mails"       element={<Mails />} />
            <Route path="finances"    element={<Finances />} />
            <Route path="urssaf"      element={<Urssaf />} />
            <Route path="prospects"   element={<Prospects />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
