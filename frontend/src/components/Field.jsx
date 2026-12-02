/** Campo de formulario con etiqueta, ayuda y error accesibles. */
export default function Field({ label, error, hint, id, className = '', children }) {
  return (
    <div className={`field ${className}`}>
      {label && <label htmlFor={id}>{label}</label>}
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="error" role="alert">{error}</span>}
    </div>
  )
}
