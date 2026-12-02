import { useState } from 'react'
import { catalogApi, eventApi } from '../../api/services'
import EmptyState from '../../components/EmptyState'
import EventCard from '../../components/EventCard'
import Spinner from '../../components/Spinner'
import { useAsync } from '../../components/useAsync'

export default function Events() {
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState({ q: '', stateId: '', page: 0 })
  const states = useAsync(() => catalogApi.list('states'), [])
  const { data, loading, error } = useAsync(
    () => eventApi.list({ q: filters.q || undefined, stateId: filters.stateId || undefined, page: filters.page, size: 9 }),
    [filters],
  )

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <div className="eyebrow">Explorar</div>
          <h1>Eventos y torneos</h1>
          <p>Encuentra convocatorias abiertas y consulta carteleras.</p>
        </div>
      </div>
      <form className="card row mb" onSubmit={(e) => { e.preventDefault(); setFilters((f) => ({ ...f, q, page: 0 })) }}>
        <label className="sr-only" htmlFor="q">Buscar</label>
        <input id="q" className="input" style={{ flex: 2, minWidth: 200 }} placeholder="Buscar por nombre o sede" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="sr-only" htmlFor="state">Estado</label>
        <select id="state" className="select" style={{ flex: 1, minWidth: 160 }} value={filters.stateId}
          onChange={(e) => setFilters((f) => ({ ...f, stateId: e.target.value, page: 0 }))}>
          <option value="">Todos los estados</option>
          {states.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button className="btn btn-navy">Buscar</button>
      </form>

      {loading && <Spinner />}
      {error && <div className="alert alert-error">{error}</div>}
      {data && data.content.length === 0 && <EmptyState title="Sin eventos">No hay eventos que coincidan con tu búsqueda.</EmptyState>}
      <div className="grid grid-3">
        {data?.content.map((e) => <EventCard key={e.id} event={e} />)}
      </div>
      {data && data.totalPages > 1 && (
        <div className="row mt" style={{ justifyContent: 'center' }}>
          <button className="btn btn-outline btn-sm" disabled={filters.page === 0} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Anterior</button>
          <span className="small muted">Página {data.page + 1} de {data.totalPages}</span>
          <button className="btn btn-outline btn-sm" disabled={data.page + 1 >= data.totalPages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Siguiente</button>
        </div>
      )}
    </div>
  )
}
