import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './auth/ProtectedRoute'
import Landing from './pages/public/Landing'
import Login from './pages/public/Login'
import Register from './pages/public/Register'
import Events from './pages/public/Events'
import EventDetail from './pages/public/EventDetail'
import AdminDashboard from './pages/admin/AdminDashboard'
import Catalogs from './pages/admin/Catalogs'
import DocumentsReview from './pages/admin/DocumentsReview'
import Users from './pages/admin/Users'
import BoxerProfile from './pages/boxer/BoxerProfile'
import MyApplications from './pages/boxer/MyApplications'
import CoachDashboard from './pages/coach/CoachDashboard'
import CoachProfile from './pages/coach/CoachProfile'
import Roster from './pages/coach/Roster'
import MyEvents from './pages/coach/MyEvents'
import EventManage from './pages/coach/EventManage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Landing />} />
        <Route path="login" element={<Login />} />
        <Route path="registro" element={<Register />} />
        <Route path="eventos" element={<Events />} />
        <Route path="eventos/:id" element={<EventDetail />} />

        <Route element={<ProtectedRoute allowedRoles={['SUPERADMIN']} />}>
          <Route path="admin" element={<AdminDashboard />} />
          <Route path="admin/catalogos" element={<Catalogs />} />
          <Route path="admin/documentos" element={<DocumentsReview />} />
          <Route path="admin/usuarios" element={<Users />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['BOXER']} />}>
          <Route path="boxeador" element={<BoxerProfile />} />
          <Route path="boxeador/postulaciones" element={<MyApplications />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['COACH']} />}>
          <Route path="entrenador" element={<CoachDashboard />} />
          <Route path="entrenador/perfil" element={<CoachProfile />} />
          <Route path="entrenador/roster" element={<Roster />} />
          <Route path="entrenador/eventos" element={<MyEvents />} />
          <Route path="entrenador/eventos/:id" element={<EventManage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
