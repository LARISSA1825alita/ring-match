import { Link } from 'react-router-dom'
import { coachApi, eventApi } from '../../api/services'
import { useAuth } from '../../auth/AuthContext'
import Spinner from '../../components/Spinner'
import { useAsync } from '../../components/useAsync'
import MyApplications from '../boxer/MyApplications'

export default function CoachDashboard() {
  const { user } = useAuth()
  const me = useAsync(() => coachApi.me(), [])
  const roster = useAsync(() => coachApi.roster(), [])
  const events = useAsync(() => eventApi.mine(), [])

  if (me.loading) return <Spinner />
  const c = me.data
  const minors = roster.data?.filter((b) => b.minor).length ?? 0
  const pendingDocs = roster.data?.filter((b) => b.verificationStatus !== 'VERIFIED').length ?? 0
  const active = events.data?.filter((e) => e.status === 'PUBLISHED' || e.status === 'CLOSED').length ?? 0

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <div className="eyebrow">Entrenador</div>
          <h1>Hola, {user.firstName}</h1>
          <p>{c?.gym ? c.gym.name : 'Aún no registras tu gimnasio'}{c?.commissionName ? ` · ${c.commissionName}` : ''}</p>
        </div>
        <div className="row">
          <Link to="/entrenador/roster" className="btn btn-outline">Mi roster</Link>
          <Link to="/entrenador/eventos" className="btn btn-primary">Mis eventos</Link>
        </div>
      </div>

      {c && c.verificationStatus !== 'VERIFIED' && (
        <div className={`alert ${c.verificationStatus === 'REJECTED' ? 'alert-error' : 'alert-dark'} mb`}>
          <strong>{c.verificationStatus === 'REJECTED' ? 'Tu licencia fue rechazada' : 'Licencia pendiente de verificación'}</strong>
          {c.licenseDocument
            ? c.verificationStatus === 'REJECTED' ? `Motivo: ${c.licenseDocument.reviewNotes || '—'}.` : 'El SuperAdmin está revisando tu licencia. Mientras tanto puedes crear eventos en borrador.'
            : 'Registra tus credenciales y sube tu licencia para poder publicar eventos.'}{' '}
          <Link to="/entrenador/perfil" style={{ color: 'inherit', fontWeight: 600 }}>Ir a credenciales</Link>
        </div>
      )}

      <div className="grid grid-4">
        <div className="card stat"><div className="value">{roster.data?.length ?? '—'}</div><div className="label">Peleadores en roster</div></div>
        <div className="card stat"><div className="value">{minors}</div><div className="label">Menores bajo tutela</div></div>
        <div className="card stat red"><div className="value">{pendingDocs}</div><div className="label">Actas sin verificar</div></div>
        <div className="card stat"><div className="value">{active}</div><div className="label">Eventos activos</div></div>
      </div>

      <h2 className="mt" style={{ marginTop: 32 }}>Postulaciones de mi roster</h2>
      <MyApplications showBoxer />
    </div>
  )
}
