export default function Spinner({ label = 'Cargando…' }) {
  return <div className="spinner" role="status" aria-label={label} />
}
