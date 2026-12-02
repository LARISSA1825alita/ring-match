import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { eventApi } from '../../api/services'
import { errorMessage } from '../../api/client'
import BoutCard from '../../components/BoutCard'
import EmptyState from '../../components/EmptyState'
import EventForm from '../../components/EventForm'
import Icon from '../../components/Icon'
import Spinner from '../../components/Spinner'
import StatusBadge from '../../components/StatusBadge'
import { useToast } from '../../components/Toast'
import { useAsync } from '../../components/useAsync'
import { GENDER_LABEL, fmtDate, fmtDateTime, fmtKg, record } from '../../utils/format'

const NEXT_ACTIONS = {
  DRAFT: [['PUBLISHED', 'Publicar convocatoria', 'btn-primary'], ['CANCELLED', 'Cancelar', 'btn-danger-ghost']],
  PUBLISHED: [['CLOSED', 'Cerrar cartelera', 'btn-navy'], ['CANCELLED', 'Cancelar', 'btn-danger-ghost']],
  CLOSED: [['FINISHED', 'Marcar finalizado', 'btn-navy'], ['PUBLISHED', 'Reabrir convocatoria', 'btn-outline']],
  FINISHED: [],
  CANCELLED: [],
}

// ---------------------------------------------------------------- Postulaciones
function ApplicationsTab({ eventId, onChange }) {
  const notify = useToast()
  const [filter, setFilter] = useState('ALL')
  const apps = useAsync(() => eventApi.applications(eventId), [eventId])

  const setStatus = async (a, status) => {
    try {
      await eventApi.setApplicationStatus(a.id, status)
      notify(status === 'ACCEPTED' ? `${a.boxer.fullName} aceptado.` : `${a.boxer.fullName} rechazado.`)
      apps.reload()
      onChange()
    } catch (e) {
      notify(errorMessage(e), 'error')
    }
  }

  if (apps.loading) return <Spinner />
  if (apps.error) return <div className="alert alert-error">{apps.error}</div>
  const list = apps.data.filter((a) => filter === 'ALL' || a.status === filter)

  return (
    <>
      <div className="row mb">
        {[['ALL', 'Todas'], ['PENDING', 'Pendientes'], ['ACCEPTED', 'Aceptadas'], ['REJECTED', 'Rechazadas']].map(([v, l]) => (
          <button key={v} className={`btn btn-sm ${filter === v ? 'btn-navy' : 'btn-outline'}`} onClick={() => setFilter(v)}>
            {l} ({v === 'ALL' ? apps.data.length : apps.data.filter((a) => a.status === v).length})
          </button>
        ))}
      </div>
      {list.length === 0 ? <div className="card"><EmptyState title="Sin postulaciones">Comparte el evento para recibir postulaciones.</EmptyState></div> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Peleador</th><th>Categoría</th><th>Peso</th><th>Edad</th><th>Récord</th><th>Exp.</th><th>Acta</th><th>Estado</th><th className="right">Acción</th></tr></thead>
            <tbody>
              {list.map((a) => {
                const b = a.boxer
                return (
                  <tr key={a.id}>
                    <td><strong>{b.fullName}</strong><div className="small muted">{b.gymName || (b.independent ? 'Independiente' : '')}{b.coachName ? ` · ${b.coachName}` : ''}</div></td>
                    <td>{b.weightCategoryName} <span className="small muted">{GENDER_LABEL[b.gender]}</span></td>
                    <td>{fmtKg(b.currentWeightKg)}</td>
                    <td>{b.age}{b.minor && <span className="badge badge-red" style={{ marginLeft: 4 }}>Menor</span>}</td>
                    <td>{record(b)}</td>
                    <td>{b.yearsExperience} a</td>
                    <td><StatusBadge kind="verification" value={b.verificationStatus} /></td>
                    <td><StatusBadge kind="application" value={a.status} />{a.hasBout && <div className="small" style={{ color: 'var(--red)' }}>Con pelea</div>}</td>
                    <td>
                      <div className="actions">
                        {a.status !== 'ACCEPTED' && (
                          <button className="btn btn-sm btn-navy" disabled={b.verificationStatus !== 'VERIFIED'}
                            title={b.verificationStatus !== 'VERIFIED' ? 'El acta debe estar aprobada (RN-04)' : undefined}
                            onClick={() => setStatus(a, 'ACCEPTED')}>Aceptar</button>
                        )}
                        {a.status !== 'REJECTED' && !a.hasBout && (
                          <button className="btn btn-sm btn-danger-ghost" onClick={() => setStatus(a, 'REJECTED')}>Rechazar</button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

// ---------------------------------------------------------------- Matchmaking
function MatchmakingTab({ event, onChange }) {
  const notify = useToast()
  const suggestions = useAsync(() => eventApi.suggestions(event.id), [event.id])
  const apps = useAsync(() => eventApi.applications(event.id), [event.id])
  const [manual, setManual] = useState({ red: '', blue: '', rounds: 3 })
  const [busy, setBusy] = useState(false)
  const canBuild = event.status === 'PUBLISHED' || event.status === 'CLOSED'

  const available = (apps.data || []).filter((a) => a.status === 'ACCEPTED' && !a.hasBout).map((a) => a.boxer)

  const create = async (redBoxerId, blueBoxerId, rounds = 3) => {
    setBusy(true)
    try {
      await eventApi.createBout(event.id, { redBoxerId, blueBoxerId, rounds })
      notify('Pelea agregada a la cartelera.')
      setManual({ red: '', blue: '', rounds: 3 })
      suggestions.reload()
      apps.reload()
      onChange()
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="layout-aside">
      <div>
        <div className="row-between mb">
          <div>
            <h3 style={{ marginBottom: 0 }}>Sugerencias automáticas</h3>
            <p className="small muted" style={{ margin: 0 }}>Parejas que cumplen todas las reglas, ordenadas por compatibilidad.</p>
          </div>
          <button className="btn btn-sm btn-outline" onClick={suggestions.reload}>Actualizar</button>
        </div>
        {!canBuild && <div className="alert mb">El evento debe estar publicado o con cartelera cerrada para armar peleas.</div>}
        {suggestions.loading && <Spinner />}
        {suggestions.error && <div className="alert alert-error">{suggestions.error}</div>}
        {suggestions.data?.length === 0 && (
          <div className="card"><EmptyState title="Sin sugerencias">Acepta más postulaciones: se necesitan peleadores compatibles de la misma categoría y rama.</EmptyState></div>
        )}
        <div className="stack">
          {suggestions.data?.map((s) => (
            <div key={`${s.red.id}-${s.blue.id}`} className="suggestion">
              <span className={`score${s.score >= 80 ? ' high' : ''}`} title="Puntaje de compatibilidad">{s.score}</span>
              <div>
                <div className="pair">
                  <span className="red-dot">●</span><strong>{s.red.fullName}</strong>
                  <span className="muted small">vs</span>
                  <span className="blue-dot">●</span><strong>{s.blue.fullName}</strong>
                </div>
                <div className="small muted">
                  {s.red.categoryName} {GENDER_LABEL[s.red.gender]} · Δ peso {s.weightDiffKg} kg · Δ edad {s.ageDiff} · Δ peleas {s.boutsDiff}
                </div>
                {s.warnings.length > 0 && <div className="small" style={{ color: 'var(--red)' }}>⚠ {s.warnings.join(' ')}</div>}
              </div>
              <button className="btn btn-primary btn-sm" disabled={busy || !canBuild} onClick={() => create(s.red.id, s.blue.id)}>
                <Icon name="bolt" size={16} /> Armar pelea
              </button>
            </div>
          ))}
        </div>
      </div>

      <aside className="card">
        <h3>Armado manual</h3>
        <p className="small muted">Elige dos peleadores aceptados. El sistema valida las reglas de emparejamiento justo.</p>
        <div className="stack">
          <div className="field">
            <label htmlFor="red">Esquina roja</label>
            <select id="red" className="select" value={manual.red} onChange={(e) => setManual((m) => ({ ...m, red: e.target.value }))}>
              <option value="">Selecciona…</option>
              {available.filter((b) => String(b.id) !== manual.blue).map((b) => (
                <option key={b.id} value={b.id}>{b.fullName} · {b.weightCategoryName} · {fmtKg(b.currentWeightKg)}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="blue">Esquina azul</label>
            <select id="blue" className="select" value={manual.blue} onChange={(e) => setManual((m) => ({ ...m, blue: e.target.value }))}>
              <option value="">Selecciona…</option>
              {available.filter((b) => String(b.id) !== manual.red).map((b) => (
                <option key={b.id} value={b.id}>{b.fullName} · {b.weightCategoryName} · {fmtKg(b.currentWeightKg)}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rounds">Rounds</label>
            <select id="rounds" className="select" value={manual.rounds} onChange={(e) => setManual((m) => ({ ...m, rounds: Number(e.target.value) }))}>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <button className="btn btn-navy btn-block" disabled={!manual.red || !manual.blue || busy || !canBuild}
            onClick={() => create(Number(manual.red), Number(manual.blue), manual.rounds)}>Crear pelea</button>
          <p className="small muted" style={{ margin: 0 }}>{available.length} peleadores aceptados sin pelea.</p>
        </div>
      </aside>
    </div>
  )
}

// ---------------------------------------------------------------- Cartelera
function CardTab({ event, onChange }) {
  const notify = useToast()
  const bouts = useAsync(() => eventApi.bouts(event.id), [event.id])
  const canResult = event.status === 'CLOSED' || event.status === 'FINISHED'
  const canEdit = event.status === 'PUBLISHED' || event.status === 'CLOSED'

  const act = async (fn, msg) => {
    try {
      await fn()
      if (msg) notify(msg)
      bouts.reload()
      onChange()
    } catch (e) {
      notify(errorMessage(e), 'error')
    }
  }

  if (bouts.loading) return <Spinner />
  if (bouts.data?.length === 0) return <div className="card"><EmptyState title="Cartelera vacía">Arma peleas desde la pestaña Matchmaking.</EmptyState></div>

  return (
    <div className="fight-card">
      {!canResult && <div className="alert">Cierra la cartelera para registrar resultados.</div>}
      {bouts.data.map((b, i) => (
        <BoutCard key={b.id} bout={b}>
          <span className="small muted" style={{ marginRight: 'auto' }}>Compatibilidad {b.compatibilityScore}/100</span>
          {canResult && (
            <select className="select" style={{ width: 'auto' }} aria-label="Resultado" value={b.result}
              onChange={(e) => act(() => eventApi.setResult(b.id, e.target.value), 'Resultado registrado y récords actualizados.')}>
              <option value="PENDING">Sin resultado</option>
              <option value="RED">Gana esquina roja</option>
              <option value="BLUE">Gana esquina azul</option>
              <option value="DRAW">Empate</option>
            </select>
          )}
          <button className="icon-btn" aria-label="Subir" disabled={i === 0} onClick={() => act(() => eventApi.moveBout(b.id, 'UP'))}><Icon name="up" size={16} /></button>
          <button className="icon-btn" aria-label="Bajar" disabled={i === bouts.data.length - 1} onClick={() => act(() => eventApi.moveBout(b.id, 'DOWN'))}><Icon name="down" size={16} /></button>
          {canEdit && b.result === 'PENDING' && (
            <button className="icon-btn" aria-label="Eliminar pelea" style={{ color: 'var(--red)' }}
              onClick={() => window.confirm('¿Eliminar esta pelea?') && act(() => eventApi.deleteBout(b.id), 'Pelea eliminada.')}>
              <Icon name="trash" size={16} />
            </button>
          )}
        </BoutCard>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- Página
export default function EventManage() {
  const { id } = useParams()
  const notify = useToast()
  const event = useAsync(() => eventApi.get(id), [id])
  const [tab, setTab] = useState('applications')
  const [editing, setEditing] = useState(false)

  if (event.loading && !event.data) return <Spinner />
  if (event.error) return <div className="container page"><div className="alert alert-error">{event.error}</div></div>
  const e = event.data

  const changeStatus = async (status, label) => {
    if (status === 'CANCELLED' && !window.confirm('¿Cancelar el evento? Esta acción no se puede deshacer.')) return
    try {
      event.setData(await eventApi.setStatus(e.id, status))
      notify(`${label}: listo.`)
    } catch (err) {
      notify(errorMessage(err), 'error')
    }
  }

  return (
    <div className="container page">
      <Link to="/entrenador/eventos" className="small">← Mis eventos</Link>
      <div className="page-header mt">
        <div>
          <div className="eyebrow">Gestión de evento</div>
          <h1>{e.name}</h1>
          <div className="row small muted">
            <StatusBadge kind="event" value={e.status} />
            <span>{fmtDateTime(e.eventDate)}</span>
            <span>· Postulaciones hasta {fmtDate(e.applicationDeadline)}</span>
          </div>
        </div>
        <div className="row">
          {(e.status === 'DRAFT' || e.status === 'PUBLISHED') && <button className="btn btn-outline" onClick={() => setEditing(true)}><Icon name="edit" size={16} /> Editar</button>}
          <Link to={`/eventos/${e.id}`} className="btn btn-ghost">Vista pública</Link>
          {NEXT_ACTIONS[e.status].map(([s, label, cls]) => (
            <button key={s} className={`btn ${cls}`} onClick={() => changeStatus(s, label)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'applications'} className={tab === 'applications' ? 'active' : ''} onClick={() => setTab('applications')}>
          Postulaciones<span className="count">{e.applicationsCount}</span>
        </button>
        <button role="tab" aria-selected={tab === 'match'} className={tab === 'match' ? 'active' : ''} onClick={() => setTab('match')}>Matchmaking</button>
        <button role="tab" aria-selected={tab === 'card'} className={tab === 'card' ? 'active' : ''} onClick={() => setTab('card')}>
          Cartelera<span className="count">{e.boutsCount}</span>
        </button>
      </div>

      {tab === 'applications' && <ApplicationsTab eventId={e.id} onChange={event.reload} />}
      {tab === 'match' && <MatchmakingTab event={e} onChange={event.reload} />}
      {tab === 'card' && <CardTab event={e} onChange={event.reload} />}

      {editing && <EventForm event={e} onClose={() => setEditing(false)} onSaved={(saved) => { setEditing(false); event.setData(saved) }} />}
    </div>
  )
}
