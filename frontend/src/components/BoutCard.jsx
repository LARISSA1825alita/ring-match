import { GENDER_LABEL, fmtKg, record } from '../utils/format'

function Corner({ boxer, side, winner }) {
  return (
    <div className={`corner ${side}${winner ? ' winner' : ''}`}>
      <span className="small muted">{side === 'red' ? 'Esquina roja' : 'Esquina azul'}</span>
      <span className="name">{boxer.fullName}</span>
      <span className="rec">{record(boxer)} · {fmtKg(boxer.weightKg)} · {boxer.age} años</span>
      {boxer.gymName && <span className="rec">{boxer.gymName}</span>}
    </div>
  )
}

const RESULT_LABEL = { RED: 'Gana roja', BLUE: 'Gana azul', DRAW: 'Empate' }

/** Pelea de la cartelera. `children` agrega controles de gestión. */
export default function BoutCard({ bout, children }) {
  return (
    <div>
      <div className="bout">
        <Corner boxer={bout.red} side="red" winner={bout.result === 'RED'} />
        <div className="vs">
          <span className="info">Pelea {bout.boutOrder}</span>
          <span className="big">VS</span>
          <span className="info">{bout.weightCategoryName} {GENDER_LABEL[bout.red.gender]}</span>
          <span className="info">{bout.rounds} rounds</span>
          {bout.result !== 'PENDING' && <span className="info" style={{ color: '#fff' }}>{RESULT_LABEL[bout.result]}</span>}
        </div>
        <Corner boxer={bout.blue} side="blue" winner={bout.result === 'BLUE'} />
      </div>
      {children && <div className="bout-toolbar">{children}</div>}
    </div>
  )
}
