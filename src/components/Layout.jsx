import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

export default function Layout({ userEmail }) {
  return (
    <div className="app-shell">
      <Sidebar userEmail={userEmail} />
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}
