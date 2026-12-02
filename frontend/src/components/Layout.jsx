import { Outlet } from 'react-router-dom'
import DemoBanner from './DemoBanner'
import Navbar from './Navbar'

const YEAR = new Date().getFullYear()

export default function Layout() {
  return (
    <div className="app-shell">
      <DemoBanner />
      <Navbar />
      <main className="app-main">
        <Outlet />
      </main>
      <footer className="footer-bar">
        <div className="container row-between">
          <span>RING<span className="accent">MATCH</span> · Boxeo amateur, torneos y matchmaking</span>
          <span>© {YEAR}</span>
        </div>
      </footer>
    </div>
  )
}
