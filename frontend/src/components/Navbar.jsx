import { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ROLE_LABEL } from '../utils/format'
import Icon from './Icon'
import Logo from './Logo'

const LINKS = {
  GUEST: [['/eventos', 'Eventos']],
  SUPERADMIN: [['/admin', 'Panel', true], ['/admin/catalogos', 'Catálogos'], ['/admin/documentos', 'Documentos'], ['/admin/usuarios', 'Usuarios'], ['/eventos', 'Eventos']],
  BOXER: [['/boxeador', 'Mi perfil', true], ['/eventos', 'Eventos'], ['/boxeador/postulaciones', 'Mis postulaciones']],
  COACH: [['/entrenador', 'Panel', true], ['/entrenador/roster', 'Mi roster'], ['/entrenador/eventos', 'Mis eventos'], ['/eventos', 'Explorar'], ['/entrenador/perfil', 'Credenciales']],
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const links = LINKS[user?.role || 'GUEST']
  const [lastPath, setLastPath] = useState(location.pathname)

  if (lastPath !== location.pathname) {
    setLastPath(location.pathname)
    setOpen(false)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className={`navbar${open ? ' open' : ''}`}>
      <div className="container">
        <Logo />
        <div className="nav-menu">
        <nav className="nav-links" aria-label="Principal">
          {links.map(([to, label, end]) => (
            <NavLink key={to} to={to} end={end}>{label}</NavLink>
          ))}
        </nav>
        <div className="nav-user">
          {user ? (
            <>
              <div className="who">
                <strong>{user.firstName} {user.lastName}</strong>
                <span>{ROLE_LABEL[user.role]}</span>
              </div>
              <button className="btn btn-sm btn-light" onClick={handleLogout}>
                <Icon name="logout" size={16} /> Salir
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="btn btn-sm btn-light">Iniciar sesión</NavLink>
              <NavLink to="/registro" className="btn btn-sm btn-primary">Crear cuenta</NavLink>
            </>
          )}
        </div>
        </div>
        <button className="nav-toggle" onClick={() => setOpen((o) => !o)} aria-label="Abrir menú" aria-expanded={open}>
          <Icon name={open ? 'close' : 'menu'} size={24} />
        </button>
      </div>
    </header>
  )
}
