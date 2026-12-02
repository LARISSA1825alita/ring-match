import { useRef, useState } from 'react'
import { documentApi } from '../api/services'
import { errorMessage } from '../api/client'
import { useToast } from './Toast'
import Icon from './Icon'

const MAX = 5 * 1024 * 1024
const TYPES = ['application/pdf', 'image/jpeg', 'image/png']

/** Carga de acta o licencia con validación de tipo y tamaño en el cliente (RN-15). */
export default function DocumentUpload({ type, boxerId, label, onUploaded }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const notify = useToast()

  const onChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!TYPES.includes(file.type)) return setError('Formato no permitido. Usa PDF, JPG o PNG.')
    if (file.size > MAX) return setError('El archivo supera 5 MB.')
    setError(null)
    setBusy(true)
    try {
      const doc = await documentApi.upload(type, file, boxerId)
      notify('Documento enviado a revisión.')
      onUploaded?.(doc)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={onChange} />
      <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => input.current.click()}>
        <Icon name="upload" size={16} /> {busy ? 'Subiendo…' : label}
      </button>
      <div className="small muted" style={{ marginTop: 4 }}>PDF, JPG o PNG · máximo 5 MB</div>
      {error && <div className="small" style={{ color: 'var(--red)', marginTop: 4 }}>{error}</div>}
    </div>
  )
}
