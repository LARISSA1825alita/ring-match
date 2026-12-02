import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { HOME_BY_ROLE, useAuth } from './AuthContext'
import Spinner from '../components/Spinner'

/** Protege rutas por rol (RBAC en el cliente). El backend valida de nuevo cada petición. */
export default function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={HOME_BY_ROLE[user.role] || '/'} replace />
  }
  return <Outlet />
}
