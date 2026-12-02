import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { eventApi } from '../../api/services'
import EmptyState from '../../components/EmptyState'
import EventForm from '../../components/EventForm'
import Icon from '../../components/Icon'
import Spinner from '../../components/Spinner'
import StatusBadge from '../../components/StatusBadge'
import { useAsync } from '../../components/useAsync'
import { fmtDate, fmtDateTime } from '../../utils/format'

export default function MyEvents() {
  const navigate = useNavigate()
  const events = useAsync(() => eventApi.mine(), [])
  const [creating, setCreating] = useState(false)

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <div className="eyebrow">Entrenador</div>
          <h1>Mis eventos</h1>
          <p>Crea torneos, recibe postulaciones y arma la cartelera.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setCreating(true)}><Icon name="plus" /> Nuevo evento</button>
      </div>
      {events.loading && <Spinner />}
      {events.error && <div className="alert alert-error">{events.error}</div>}
      {events.data?.length === 0 && (
        <div className="card"><EmptyState title="Sin eventos" action={<button className="btn btn-primary" onClick={() => setCreating(true)}>Crear mi primer evento</button>}>Organiza tu primer torneo.</EmptyState></div>
      )}
      {events.data?.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Evento</th><th>Fecha</th><th>Cierre de postulación</th><th>Postulados</th><th>Peleas</th><th>Estado</th><th className="right"></th></tr></thead>
            <tbody>
              {events.data.map((e) => (
                <tr key={e.id}>
                  <td><strong>{e.name}</strong><div className="small muted">{e.venue}</div></td>
                  <td>{fmtDateTime(e.eventDate)}</td>
                  <td>{fmtDate(e.applicationDeadline)}</td>
                  <td>{e.applicationsCount}</td>
                  <td>{e.boutsCount}</td>
                  <td><StatusBadge kind="event" value={e.status} /></td>
                  <td className="right"><Link to={`/entrenador/eventos/${e.id}`} className="btn btn-sm btn-navy">Gestionar</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {creating && <EventForm onClose={() => setCreating(false)} onSaved={(e) => navigate(`/entrenador/eventos/${e.id}`)} />}
    </div>
  )
}
