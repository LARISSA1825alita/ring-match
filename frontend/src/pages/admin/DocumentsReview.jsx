import { useState } from 'react'
import { adminApi } from '../../api/services'
import { errorMessage } from '../../api/client'
import DocumentViewer from '../../components/DocumentViewer'
import EmptyState from '../../components/EmptyState'
import Icon from '../../components/Icon'
import Spinner from '../../components/Spinner'
import StatusBadge from '../../components/StatusBadge'
import { useToast } from '../../components/Toast'
import { useAsync } from '../../components/useAsync'
import { fmtDate, fmtDateTime } from '../../utils/format'

function ReviewPanel({ doc, onDone }) {
  const notify = useToast()
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const decide = async (status) => {
    if (status === 'REJECTED' && !notes.trim()) return setError('Escribe el motivo del rechazo.')
    setBusy(true)
    try {
      await adminApi.review(doc.id, { status, notes })
      notify(status === 'APPROVED' ? 'Documento aprobado.' : 'Documento rechazado.')
      onDone()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt">
      <div className="alert mb">
        <strong>{doc.typeName} · {doc.subjectName}</strong>
        {doc.subjectBirthDate && <>Fecha de nacimiento declarada: <strong>{fmtDate(doc.subjectBirthDate)}</strong> ({doc.subjectAge} años). Compárala con el acta.</>}
        {doc.licenseNumber && <>Licencia declarada: <strong>{doc.licenseNumber}</strong>.</>}
      </div>
      {doc.status === 'PENDING' ? (
        <>
          <label htmlFor="notes" className="small"><strong>Observaciones</strong> (obligatorias si rechazas)</label>
          <textarea id="notes" className="textarea" value={notes} onChange={(e) => { setNotes(e.target.value); setError(null) }} />
          {error && <div className="small" style={{ color: 'var(--red)' }}>{error}</div>}
          <div className="form-actions">
            <button className="btn btn-outline" disabled={busy} onClick={() => decide('REJECTED')}><Icon name="x" size={16} /> Rechazar</button>
            <button className="btn btn-navy" disabled={busy} onClick={() => decide('APPROVED')}><Icon name="check" size={16} /> Aprobar</button>
          </div>
        </>
      ) : (
        <p className="small muted">Dictamen: <StatusBadge kind="document" value={doc.status} /> {doc.reviewNotes && `· ${doc.reviewNotes}`}</p>
      )}
    </div>
  )
}

export default function DocumentsReview() {
  const [status, setStatus] = useState('PENDING')
  const [viewing, setViewing] = useState(null)
  const list = useAsync(() => adminApi.documents(status), [status])

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <div className="eyebrow">SuperAdmin</div>
          <h1>Revisión de documentos</h1>
          <p>Valida actas de nacimiento y licencias de entrenador.</p>
        </div>
      </div>
      <div className="tabs">
        {[['PENDING', 'Pendientes'], ['APPROVED', 'Aprobados'], ['REJECTED', 'Rechazados'], ['', 'Todos']].map(([v, l]) => (
          <button key={v} className={status === v ? 'active' : ''} onClick={() => setStatus(v)}>{l}</button>
        ))}
      </div>
      {list.loading && <Spinner />}
      {list.error && <div className="alert alert-error">{list.error}</div>}
      {list.data?.length === 0 && <div className="card"><EmptyState title="Bandeja vacía">No hay documentos en esta vista.</EmptyState></div>}
      {list.data?.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Tipo</th><th>Titular</th><th>Subido por</th><th>Fecha</th><th>Estado</th><th className="right">Acción</th></tr></thead>
            <tbody>
              {list.data.map((d) => (
                <tr key={d.id}>
                  <td>{d.typeName}</td>
                  <td><strong>{d.subjectName}</strong>{d.subjectAge != null && <div className="small muted">{d.subjectAge} años</div>}</td>
                  <td>{d.uploadedByName}</td>
                  <td>{fmtDateTime(d.uploadedAt)}</td>
                  <td><StatusBadge kind="document" value={d.status} /></td>
                  <td className="right"><button className="btn btn-sm btn-navy" onClick={() => setViewing(d)}><Icon name="eye" size={16} /> {d.status === 'PENDING' ? 'Revisar' : 'Ver'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {viewing && (
        <DocumentViewer documentId={viewing.id} title={`${viewing.typeName} · ${viewing.originalName}`} onClose={() => setViewing(null)}
          footer={<ReviewPanel doc={viewing} onDone={() => { setViewing(null); list.reload() }} />} />
      )}
    </div>
  )
}
