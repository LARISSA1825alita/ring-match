import { Link } from 'react-router-dom'
import { adminApi } from '../../api/services'
import Spinner from '../../components/Spinner'
import { useAsync } from '../../components/useAsync'
import { STATUS } from '../../utils/format'

export default function AdminDashboard() {
  const { data, loading, error } = useAsync(() => adminApi.stats(), [])

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <div className="eyebrow">SuperAdmin</div>
          <h1>Panel general</h1>
          <p>Indicadores del sistema en tiempo real.</p>
        </div>
      </div>
      {loading && <Spinner />}
      {error && <div className="alert alert-error">{error}</div>}
      {data && (
        <>
          <div className="grid grid-4">
            <div className="card stat red"><div className="value">{data.pendingDocuments}</div><div className="label">Documentos por revisar</div></div>
            <div className="card stat"><div className="value">{data.boxers}</div><div className="label">Peleadores activos</div></div>
            <div className="card stat"><div className="value">{data.coaches}</div><div className="label">Entrenadores ({data.verifiedCoaches} verificados)</div></div>
            <div className="card stat"><div className="value">{data.admins}</div><div className="label">Administradores</div></div>
          </div>

          <div className="grid grid-2 mt">
            <div className="card">
              <div className="card-title"><h3>Eventos por estado</h3></div>
              <div className="table-wrap">
                <table className="table">
                  <tbody>
                    {Object.entries(data.eventsByStatus).map(([s, n]) => (
                      <tr key={s}><td>{STATUS.event[s][0]}</td><td className="right"><strong>{n}</strong></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="card card-navy">
              <h3>Accesos rápidos</h3>
              <div className="stack">
                <Link to="/admin/documentos" className="btn btn-primary btn-block">Revisar documentos ({data.pendingDocuments})</Link>
                <Link to="/admin/catalogos" className="btn btn-light btn-block">Administrar catálogos</Link>
                <Link to="/admin/usuarios" className="btn btn-light btn-block">Gestionar usuarios</Link>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
