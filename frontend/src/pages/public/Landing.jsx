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
