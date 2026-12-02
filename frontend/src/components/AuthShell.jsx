import Icon from './Icon'

/** Diseño compartido de inicio de sesión y registro: panel de marca + formulario. */
export default function AuthShell({ eyebrow, title, accent, text, points = [], children }) {
  return (
    <div className="auth-wrap">
      <aside className="auth-side">
        <svg className="auth-ropes" viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true">
          {[120, 240, 360].map((y) => (
            <line key={y} x1="-20" y1={y + 80} x2="620" y2={y - 80} stroke="currentColor" strokeWidth="9" />
          ))}
        </svg>
        <div className="auth-side-inner">
          <div className="eyebrow">{eyebrow}</div>
          <h1>{title} <span className="accent">{accent}</span></h1>
          <p className="lead">{text}</p>
          {points.length > 0 && (
            <ul className="auth-points">
              {points.map(([icon, head, body]) => (
                <li key={head}>
                  <span className="auth-point-icon"><Icon name={icon} size={20} /></span>
                  <span><strong>{head}</strong>{body}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="auth-side-tag">Boxeo amateur · Torneos · Matchmaking</div>
      </aside>
      <div className="auth-form">{children}</div>
    </div>
  )
}
