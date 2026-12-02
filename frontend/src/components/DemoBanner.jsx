import { useState } from 'react'
import { DEMO } from '../demo/flag'

/** Aviso del modo demo con cuentas de prueba y botón para reiniciar los datos. */
export default function DemoBanner() {
  const [open, setOpen] = useState(false)
  if (!DEMO) return null

  const reset = async () => {
    const { resetDemo } = await import('../demo/server')
    resetDemo()
    localStorage.removeItem('ringmatch.token')
    window.location.assign(import.meta.env.BASE_URL)
  }

  return (
    <div className="demo-banner" role="note">
      <div className="container demo-banner-row">
        <span><strong>Modo demo</strong> · los datos viven en tu navegador, sin servidor.</span>
        <button type="button" className="demo-link" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? 'Ocultar cuentas' : 'Ver cuentas de prueba'}
        </button>
        <button type="button" className="demo-link" onClick={reset}>Reiniciar datos</button>
      </div>
      {open && (
        <div className="container demo-accounts">
          <span><b>SuperAdmin</b> admin@ringmatch.local · Admin123!</span>
          <span><b>Entrenador</b> coach@ringmatch.local · Coach123!</span>
          <span><b>Boxeador</b> boxer@ringmatch.local · Boxer123!</span>
        </div>
      )}
    </div>
  )
}
