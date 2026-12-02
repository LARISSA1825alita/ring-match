import { useState } from 'react'
import { adminApi } from '../../api/services'
import { errorMessage } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import Spinner from '../../components/Spinner'
import { useToast } from '../../components/Toast'
import { useAsync } from '../../components/useAsync'
import { ROLE_LABEL, fmtDate } from '../../utils/format'

export default function Users() {
  const { user: me } = useAuth()
  const notify = useToast()
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState({ role: '', q: '', page: 0 })
  const list = useAsync(() => adminApi.users({ role: filters.role || undefined, q: filters.q || undefined, page: filters.page, size: 20 }), [filters])

  const toggle = async (u) => {
    const verb = u.active ? 'desactivar' : 'activar'
    if (!window.confirm(`¿Seguro que quieres ${verb} a ${u.firstName} ${u.lastName}?`)) return
    try {
      await adminApi.setActive(u.id, !u.active)
      notify(`Usuario ${u.active ? 'desactivado' : 'activado'}.`)
      list.reload()
    } catch (e) {
      notify(errorMessage(e), 'error')
    }
  }

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <div className="eyebrow">SuperAdmin</div>
          <h1>Usuarios</h1>
          <p>Activa o desactiva cuentas. Una cuenta desactivada no puede iniciar sesión.</p>
        </div>
      </div>
      <form className="card row mb" onSubmit={(e) => { e.preventDefault(); setFilters((f) => ({ ...f, q, page: 0 })) }}>
        <input className="input" style={{ flex: 2, minWidth: 200 }} placeholder="Buscar por nombre o correo" aria-label="Buscar" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="select" style={{ flex: 1, minWidth: 160 }} aria-label="Rol" value={filters.role} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value, page: 0 }))}>
          <option value="">Todos los roles</option>
          {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="btn btn-navy">Buscar</button>
      </form>
      {list.loading && <Spinner />}
      {list.error && <div className="alert alert-error">{list.error}</div>}
      {list.data && (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Alta</th><th>Estado</th><th className="right">Acción</th></tr></thead>
              <tbody>
                {list.data.content.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.firstName} {u.lastName}</strong></td>
                    <td>{u.email}</td>
                    <td>{ROLE_LABEL[u.role]}</td>
                    <td>{fmtDate(u.createdAt)}</td>
                    <td><span className={`badge ${u.active ? 'badge-navy' : 'badge-red'}`}>{u.active ? 'Activo' : 'Inactivo'}</span></td>
                    <td className="right">
                      {u.id !== me.id && (
                        <button className={`btn btn-sm ${u.active ? 'btn-danger-ghost' : 'btn-outline'}`} onClick={() => toggle(u)}>
                          {u.active ? 'Desactivar' : 'Activar'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {list.data.totalPages > 1 && (
            <div className="row mt" style={{ justifyContent: 'center' }}>
              <button className="btn btn-outline btn-sm" disabled={filters.page === 0} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Anterior</button>
              <span className="small muted">Página {list.data.page + 1} de {list.data.totalPages}</span>
              <button className="btn btn-outline btn-sm" disabled={list.data.page + 1 >= list.data.totalPages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Siguiente</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
