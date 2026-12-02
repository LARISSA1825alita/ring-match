import { Link } from 'react-router-dom'
import { eventApi } from '../../api/services'
import { errorMessage } from '../../api/client'
import EmptyState from '../../components/EmptyState'
import Spinner from '../../components/Spinner'
import StatusBadge from '../../components/StatusBadge'
import { useToast } from '../../components/Toast'
import { useAsync } from '../../components/useAsync'
import { fmtDate, fmtDateTime } from '../../utils/format'

/** También la usa el entrenador para ver las postulaciones de su roster. */
export default function MyApplications({ showBoxer = false }) {
  const notify = useToast()
  const list = useAsync(() => eventApi.myApplications(), [])

  const withdraw = async (a) => {
    if (!window.confirm(`¿Retirar la postulación a "${a.eventName}"?`)) return
    try {
      await eventApi.withdraw(a.id)
      notify('Postulación retirada.')
      list.reload()
    } catch (e) {
      notify(errorMessage(e), 'error')
    }
  }

  return (
    <div className={showBoxer ? '' : 'container page'}>
      {!showBoxer && (
        <div className="page-header">
          <div>
            <div className="eyebrow">Boxeador</div>
            <h1>Mis postulaciones</h1>
            <p>Sigue el estado de tus solicitudes a eventos.</p>
          </div>
          <Link to="/eventos" className="btn btn-primary">Explorar eventos</Link>
        </div>
      )}
      {list.loading && <Spinner />}
      {list.error && <div className="alert alert-error">{list.error}</div>}
      {list.data?.length === 0 && (
        <div className="card"><EmptyState title="Sin postulaciones" action={<Link to="/eventos" className="btn btn-primary">Ver eventos</Link>}>Aún no te has postulado a ningún evento.</EmptyState></div>
      )}
      {list.data?.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Evento</th>{showBoxer && <th>Peleador</th>}<th>Fecha del evento</th><th>Enviada</th><th>Estado</th><th className="right">Acción</th></tr></thead>
            <tbody>
              {list.data.map((a) => (
                <tr key={a.id}>
                  <td><Link to={`/eventos/${a.eventId}`}><strong>{a.eventName}</strong></Link></td>
                  {showBoxer && <td>{a.boxer.fullName}</td>}
                  <td>{fmtDateTime(a.eventDate)}</td>
                  <td>{fmtDate(a.appliedAt)}</td>
                  <td>
                    <StatusBadge kind="application" value={a.status} />
                    {a.hasBout && <div className="small" style={{ color: 'var(--red)', fontWeight: 600 }}>Pelea asignada</div>}
                  </td>
                  <td className="right">
                    {!a.hasBout && a.status !== 'REJECTED' && (
                      <button className="btn btn-sm btn-danger-ghost" onClick={() => withdraw(a)}>Retirar</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
