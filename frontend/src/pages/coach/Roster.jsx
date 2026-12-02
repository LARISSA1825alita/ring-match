import { useRef, useState } from 'react'
import { coachApi } from '../../api/services'
import { errorMessage } from '../../api/client'
import DocumentUpload from '../../components/DocumentUpload'
import DocumentViewer from '../../components/DocumentViewer'
import EmptyState from '../../components/EmptyState'
import Icon from '../../components/Icon'
import Modal from '../../components/Modal'
import RosterForm from '../../components/RosterForm'
import Spinner from '../../components/Spinner'
import StatusBadge from '../../components/StatusBadge'
import { useToast } from '../../components/Toast'
import { useAsync } from '../../components/useAsync'
import { GENDER_LABEL, downloadBlob, fmtKg, record } from '../../utils/format'

function BulkUpload({ onClose, onDone }) {
  const notify = useToast()
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const template = async () => downloadBlob(await coachApi.template(), 'plantilla_roster.csv')

  const upload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv')) return setError('Selecciona un archivo .csv')
    if (file.size > 1024 * 1024) return setError('El archivo no debe superar 1 MB.')
    setBusy(true)
    setError(null)
    try {
      const r = await coachApi.bulk(file)
      setResult(r)
      if (r.created > 0) {
        notify(`${r.created} peleadores agregados.`)
        onDone()
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Carga masiva de peleadores" onClose={onClose}>
      <ol className="small" style={{ paddingLeft: 18 }}>
        <li>Descarga la plantilla CSV y llénala (una fila por peleador, máximo 200).</li>
        <li>Fecha en formato <code>AAAA-MM-DD</code>, sexo <code>M</code> o <code>F</code>. El tutor es obligatorio para menores.</li>
        <li>Sube el archivo: las filas válidas se registran y verás el detalle de las que tengan errores.</li>
      </ol>
      <div className="row mb">
        <button className="btn btn-outline" onClick={template}><Icon name="download" size={16} /> Descargar plantilla</button>
        <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={upload} />
        <button className="btn btn-primary" disabled={busy} onClick={() => input.current.click()}>
          <Icon name="upload" size={16} /> {busy ? 'Procesando…' : 'Subir CSV'}
        </button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {result && (
        <div className="stack">
          <div className="alert"><strong>{result.created} registrados · {result.errors.length} con error</strong></div>
          {result.errors.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Fila</th><th>Motivo</th></tr></thead>
                <tbody>{result.errors.map((e) => <tr key={e.row}><td>{e.row}</td><td>{e.message}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

export default function Roster() {
  const notify = useToast()
  const roster = useAsync(() => coachApi.roster(), [])
  const [editing, setEditing] = useState(null)
  const [bulk, setBulk] = useState(false)
  const [docsFor, setDocsFor] = useState(null)
  const [viewing, setViewing] = useState(null)

  const remove = async (b) => {
    if (!window.confirm(`¿Dar de baja a ${b.fullName} del roster?`)) return
    try {
      await coachApi.removeBoxer(b.id)
      notify('Peleador dado de baja.')
      roster.reload()
    } catch (e) {
      notify(errorMessage(e), 'error')
    }
  }

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <div className="eyebrow">Entrenador</div>
          <h1>Mi roster</h1>
          <p>Peleadores mayores y menores de edad bajo tu responsabilidad.</p>
        </div>
        <div className="row">
          <button className="btn btn-outline" onClick={() => setBulk(true)}><Icon name="upload" size={16} /> Carga masiva</button>
          <button className="btn btn-primary" onClick={() => setEditing({})}><Icon name="plus" /> Agregar peleador</button>
        </div>
      </div>

      {roster.loading && <Spinner />}
      {roster.error && <div className="alert alert-error">{roster.error}</div>}
      {roster.data?.length === 0 && (
        <div className="card"><EmptyState title="Tu roster está vacío" action={<button className="btn btn-primary" onClick={() => setEditing({})}>Agregar peleador</button>}>Registra a tus peleadores uno por uno o con un archivo CSV.</EmptyState></div>
      )}
      {roster.data?.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Peleador</th><th>Edad</th><th>Rama</th><th>Peso</th><th>Categoría</th><th>Récord</th><th>Acta</th><th className="right">Acciones</th></tr></thead>
            <tbody>
              {roster.data.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.fullName}</strong>{b.minor && <div className="small muted">Tutor: {b.guardianName}</div>}</td>
                  <td>{b.age} {b.minor && <span className="badge badge-red" style={{ marginLeft: 4 }}>Menor</span>}</td>
                  <td>{GENDER_LABEL[b.gender]}</td>
                  <td>{fmtKg(b.currentWeightKg)}</td>
                  <td>{b.weightCategoryName || <span className="muted">—</span>}</td>
                  <td>{record(b)}</td>
                  <td><button className="btn btn-ghost btn-sm" style={{ padding: 0 }} onClick={() => setDocsFor(b)}><StatusBadge kind="verification" value={b.verificationStatus} /></button></td>
                  <td>
                    <div className="actions">
                      <button className="icon-btn" aria-label={`Acta de ${b.fullName}`} onClick={() => setDocsFor(b)}><Icon name="file" size={16} /></button>
                      <button className="icon-btn" aria-label={`Editar ${b.fullName}`} onClick={() => setEditing(b)}><Icon name="edit" size={16} /></button>
                      <button className="icon-btn" aria-label={`Dar de baja a ${b.fullName}`} style={{ color: 'var(--red)' }} onClick={() => remove(b)}><Icon name="trash" size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <RosterForm boxer={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); roster.reload() }} />}
      {bulk && <BulkUpload onClose={() => setBulk(false)} onDone={roster.reload} />}
      {docsFor && (
        <Modal title={`Acta de nacimiento · ${docsFor.fullName}`} onClose={() => setDocsFor(null)}>
          <div className="stack">
            <div className="row-between">
              <span>Estado de verificación</span>
              <StatusBadge kind="verification" value={docsFor.verificationStatus} />
            </div>
            {docsFor.birthCertificate ? (
              <>
                <button className="btn btn-outline btn-sm" onClick={() => setViewing(docsFor.birthCertificate.id)}><Icon name="eye" size={16} /> Ver {docsFor.birthCertificate.originalName}</button>
                {docsFor.birthCertificate.reviewNotes && <div className="alert alert-error small">Observación: {docsFor.birthCertificate.reviewNotes}</div>}
              </>
            ) : <p className="small muted">Aún no se ha subido el acta.</p>}
            <DocumentUpload type="BIRTH_CERTIFICATE" boxerId={docsFor.id} label={docsFor.birthCertificate ? 'Reemplazar acta' : 'Subir acta'}
              onUploaded={() => { setDocsFor(null); roster.reload() }} />
          </div>
        </Modal>
      )}
      {viewing && <DocumentViewer documentId={viewing} title="Acta de nacimiento" onClose={() => setViewing(null)} />}
    </div>
  )
}
