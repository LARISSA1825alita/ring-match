import { useEffect, useState } from 'react'
import { documentApi } from '../api/services'
import { errorMessage } from '../api/client'
import Modal from './Modal'
import Spinner from './Spinner'

/** Muestra un documento protegido descargándolo con el token del usuario. */
export default function DocumentViewer({ documentId, title = 'Documento', onClose, footer }) {
  const [state, setState] = useState({ url: null, type: null, error: null })

  useEffect(() => {
    let url
    documentApi.blob(documentId)
      .then((blob) => {
        url = URL.createObjectURL(blob)
        setState({ url, type: blob.type, error: null })
      })
      .catch((e) => setState({ url: null, type: null, error: errorMessage(e) }))
    return () => url && URL.revokeObjectURL(url)
  }, [documentId])

  return (
    <Modal title={title} onClose={onClose} wide>
      {state.error && <div className="alert alert-error">{state.error}</div>}
      {!state.url && !state.error && <Spinner />}
      {state.url && (state.type === 'application/pdf'
        ? <iframe className="doc-preview" src={state.url} title={title} />
        : <div className="doc-preview" style={{ height: 'auto', padding: 8 }}><img src={state.url} alt={title} /></div>)}
      {footer}
    </Modal>
  )
}
