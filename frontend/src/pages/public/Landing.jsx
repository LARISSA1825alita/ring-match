import { Link } from 'react-router-dom'
import { eventApi } from '../../api/services'
import { useAuth, HOME_BY_ROLE } from '../../auth/AuthContext'
import EventCard from '../../components/EventCard'
import Icon from '../../components/Icon'
import { useAsync } from '../../components/useAsync'

const FEATURES = [
  ['glove', 'Para boxeadores', 'Crea tu perfil deportivo, verifica tu edad con tu acta y postúlate a torneos con un clic.'],
  ['users', 'Para entrenadores', 'Administra tu gimnasio y tu roster, incluso menores bajo tu tutela, con alta individual o masiva.'],
  ['bolt', 'Matchmaking justo', 'Sugerencias automáticas por categoría, peso, edad y experiencia, con puntaje de compatibilidad.'],
]

export default function Landing() {
  const { user } = useAuth()
  const { data } = useAsync(() => eventApi.list({ size: 3 }), [])

  return (
    <>
      <section className="hero">
        <svg className="ropes" viewBox="0 0 400 300" aria-hidden="true">
          {[60, 140, 220].map((y) => <line key={y} x1="0" y1={y} x2="400" y2={y - 40} stroke="#fff" strokeWidth="10" />)}
          <rect x="360" y="0" width="24" height="300" fill="#C8102E" />
        </svg>
        <svg className="glove-art" viewBox="0 0 200 230" aria-hidden="true">
          <defs>
            <linearGradient id="gl" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff3b55" />
              <stop offset=".55" stopColor="#C8102E" />
              <stop offset="1" stopColor="#7a0819" />
            </linearGradient>
          </defs>
          <path d="M60 20c30-18 90-16 112 18 14 22 14 58 4 86-8 22-26 36-48 40H78c-26 0-46-20-46-46v-12c0-14 10-24 24-24h6V60c0-18-4-30-2-40z" fill="url(#gl)" />
          <path d="M32 106c-14-2-26 8-26 24s12 26 26 22" fill="url(#gl)" />
          <path d="M70 70c12-6 34-6 48 2" stroke="#fff" strokeOpacity=".35" strokeWidth="6" strokeLinecap="round" fill="none" />
          <rect x="66" y="164" width="96" height="52" rx="10" fill="#f4f6fa" />
          <rect x="66" y="180" width="96" height="10" fill="#0B1F3A" />
          <path d="M84 40c20-10 50-10 72 6" stroke="#fff" strokeOpacity=".25" strokeWidth="10" strokeLinecap="round" fill="none" />
        </svg>
        <div className="container hero-content">
          <div className="eyebrow" style={{ color: '#ff5a6e' }}>Boxeo amateur · Torneos · Matchmaking</div>
          <h1>Cada pelea, <span className="accent">justa</span>. Cada torneo, en un solo lugar.</h1>
          <p className="lead">RingMatch conecta a boxeadores amateurs con entrenadores y organizadores para armar carteleras parejas por peso, edad y experiencia.</p>
          <div className="row">
            {user
              ? <Link to={HOME_BY_ROLE[user.role]} className="btn btn-primary btn-lg btn-shine">Ir a mi panel <Icon name="arrow" size={18} /></Link>
              : <Link to="/registro" className="btn btn-primary btn-lg btn-shine">Crear cuenta <Icon name="arrow" size={18} /></Link>}
            <Link to="/eventos" className="btn btn-light btn-lg">Ver eventos</Link>
          </div>
          <div className="hero-stats">
            <div className="hero-stat"><strong>≤ 3 kg</strong><span>Diferencia de peso</span></div>
            <div className="hero-stat"><strong>22</strong><span>Categorías de peso</span></div>
            <div className="hero-stat"><strong>0–100</strong><span>Puntaje de compatibilidad</span></div>
          </div>
        </div>
      </section>

      <section className="container page">
        <div className="grid grid-3">
          {FEATURES.map(([icon, title, text]) => (
            <div key={title} className="card feature">
              <span className="feature-icon"><Icon name={icon} size={24} /></span>
              <h3>{title}</h3>
              <p className="muted" style={{ margin: 0 }}>{text}</p>
            </div>
          ))}
        </div>

        <div className="row-between mt" style={{ marginTop: 40 }}>
          <div>
            <div className="eyebrow">Próximamente</div>
            <h2>Eventos abiertos</h2>
          </div>
          <Link to="/eventos" className="btn btn-outline btn-sm">Ver todos</Link>
        </div>
        <div className="grid grid-3 mt">
          {data?.content?.map((e) => <EventCard key={e.id} event={e} />)}
          {data && data.content.length === 0 && <p className="muted">Aún no hay eventos publicados.</p>}
        </div>
      </section>
    </>
  )
}
