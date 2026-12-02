import { Link } from 'react-router-dom'
import { fmtDate, parseDate } from '../utils/format'
import Icon from './Icon'
import StatusBadge from './StatusBadge'

export default function EventCard({ event, to }) {
  const d = parseDate(event.eventDate)
  return (
    <article className="card event-card">
      <div className="date-band">
        <div>
          <div className="day">{d.getDate()}</div>
          <div className="month">{d.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}</div>
        </div>
        <StatusBadge kind="event" value={event.status} />
      </div>
      <div className="body">
        <h3>{event.name}</h3>
        <div className="meta">
          <span><Icon name="pin" size={14} /> {event.venue}{event.municipalityName ? `, ${event.municipalityName}` : ''}</span>
          <span><Icon name="calendar" size={14} /> Postulaciones hasta {fmtDate(event.applicationDeadline)}</span>
          {event.commissionName && <span><Icon name="shield" size={14} /> Avala {event.commissionName}</span>}
        </div>
        <div className="footer">
          <span className="small muted">{event.boutsCount} peleas · {event.applicationsCount} postulados</span>
          <Link to={to || `/eventos/${event.id}`} className="btn btn-sm btn-navy">Ver evento</Link>
        </div>
      </div>
    </article>
  )
}
