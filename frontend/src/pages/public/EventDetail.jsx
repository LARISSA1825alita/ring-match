import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { coachApi, eventApi } from '../../api/services'
import { errorMessage } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import BoutCard from '../../components/BoutCard'
import EmptyState from '../../components/EmptyState'
import Icon from '../../components/Icon'
import Spinner from '../../components/Spinner'
import StatusBadge from '../../components/StatusBadge'
import { useToast } from '../../components/Toast'
import { useAsync } from '../../components/useAsync'
import { fmtDate, fmtDateTime } from '../../utils/format'

function BoxerApply({ event, onApplied }) {
  const notify = useToast()
  const mine = useAsync(() => eventApi.myApplications(), [])
  const [busy, setBusy] = useState(false)
  const current = mine.data?.find((a) => a.eventId === event.id)

  const apply = async () => {
    setBusy(true)
    try {
      await eventApi.apply(event.id)
      notify('¡Postulación enviada! El organizador la revisará.')
      mine.reload()
      onApplied()
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (mine.loading) return <Spinner />
  if (current) {
    return (
      <div className="stack">
        <p style={{ margin: 0 }}>Ya estás postulado a este evento.</p>
        <StatusBadge kind="application" value={current.status} />
        <Link to="/boxeador/postulaciones" className="btn btn-outline btn-sm">Ver mis postulaciones</Link>
      </div>
    )
  }
  return (
    <button className="btn btn-primary btn-lg btn-block" onClick={apply} disabled={busy || !event.applicationsOpen}>
      <Icon name="bolt" /> {busy ? 'Enviando…' : 'Postularme'}
    </button>
  )
}

function CoachApply({ event, onApplied }) {
  const notify = useToast()
  const roster = useAsync(() => coachApi.roster(), [])
  const apps = useAsync(() => eventApi.myApplications(), [])
  const [boxerId, setBoxerId] = useState('')
  const [busy, setBusy] = useState(false)

  const applied = new Set(apps.data?.filter((a) => a.eventId === event.id).map((a) => a.boxer.id))
  const available = roster.data?.filter((b) => !applied.has(b.id)) || []

  const apply = async () => {
    setBusy(true)
    try {
      await eventApi.apply(event.id, Number(boxerId))
      notify('Peleador postulado.')
      setBoxerId('')
      apps.reload()
      onApplied()
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (roster.loading) return <Spinner />
  if (!roster.data?.length) {
    return <p className="small muted">Registra peleadores en tu <Link to="/entrenador/roster">roster</Link> para postularlos.</p>
  }
  return (
    <div className="stack">
      <label className="small" htmlFor="boxer-apply"><strong>Postular a un peleador de tu roster</strong></label>
      <select id="boxer-apply" className="select" value={boxerId} onChange={(e) => setBoxerId(e.target.value)}>
        <option value="">Selecciona…</option>
        {available.map((b) => (
          <option key={b.id} value={b.id}>{b.fullName} · {b.weightCategoryName || 'sin categoría'} · {b.age} años</option>
        ))}
      </select>
      <button className="btn btn-primary btn-block" onClick={apply} disabled={!boxerId || busy || !event.applicationsOpen}>
        {busy ? 'Enviando…' : 'Postular'}
      </button>
      {applied.size > 0 && <p className="small muted" style={{ margin: 0 }}>{applied.size} de tus peleadores ya están postulados.</p>}
    </div>
  )
}

export default function EventDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const event = useAsync(() => eventApi.get(id), [id])
  const bouts = useAsync(() => eventApi.bouts(id), [id])

  if (event.loading) return <Spinner />
  if (event.error) return <div className="container page"><div className="alert alert-error">{event.error}</div></div>
  const e = event.data
  const isOrganizer = user?.role === 'COACH' && e.organizerUserId === user.id

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <div className="eyebrow">{e.commissionName ? `Avalado por ${e.commissionName}` : 'Evento amateur'}</div>
          <h1>{e.name}</h1>
          <div className="row">
            <StatusBadge kind="event" value={e.status} />
            <span className="muted small"><Icon name="calendar" size={14} /> {fmtDateTime(e.eventDate)}</span>
          </div>
        </div>
        {isOrganizer && <Link to={`/entrenador/eventos/${e.id}`} className="btn btn-navy">Gestionar evento</Link>}
      </div>

      <div className="layout-aside">
        <div className="stack">
          <div className="card">
            <h3>Detalles</h3>
            {e.description && <p>{e.description}</p>}
            <div className="grid grid-2 small">
              <div><strong>Sede</strong><br />{e.venue}</div>
              <div><strong>Ubicación</strong><br />{[e.municipalityName, e.stateName].filter(Boolean).join(', ') || '—'}</div>
              <div><strong>Organiza</strong><br />{e.organizerName}{e.gymName ? ` · ${e.gymName}` : ''}</div>
              <div><strong>Postulaciones hasta</strong><br />{fmtDate(e.applicationDeadline)}</div>
            </div>
          </div>

          <div>
            <h2>Cartelera</h2>
            {bouts.loading && <Spinner />}
            {bouts.data?.length === 0 && <div className="card"><EmptyState title="Cartelera en construcción">El organizador aún no ha armado las peleas.</EmptyState></div>}
            <div className="fight-card">
              {bouts.data?.map((b) => <BoutCard key={b.id} bout={b} />)}
            </div>
          </div>
        </div>

        <aside className="card card-navy">
          <h3>Participa</h3>
          {!e.applicationsOpen && <p style={{ color: 'rgba(255,255,255,.75)' }}>La convocatoria de este evento está cerrada.</p>}
          {e.applicationsOpen && !user && (
            <>
              <p style={{ color: 'rgba(255,255,255,.75)' }}>Inicia sesión como boxeador o entrenador para postularte.</p>
              <Link to="/login" className="btn btn-primary btn-block">Iniciar sesión</Link>
            </>
          )}
          {user?.role === 'BOXER' && <div style={{ color: 'var(--white)' }}><BoxerApply event={e} onApplied={event.reload} /></div>}
          {user?.role === 'COACH' && (
            <div className="card" style={{ padding: 14 }}><CoachApply event={e} onApplied={event.reload} /></div>
          )}
          <p className="small mt" style={{ color: 'rgba(255,255,255,.6)', marginBottom: 0 }}>
            {e.applicationsCount} postulados · {e.boutsCount} peleas armadas
          </p>
        </aside>
      </div>
    </div>
  )
}
