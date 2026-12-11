import { Check } from 'lucide-react'
import { STATUSES } from '../../config/constants.js'
import { formatTime } from '../../utils/time.js'

// The six-step progress line. Prop: incident (with its status and history).
export default function StatusTimeline({ incident }) {
  const current = STATUSES.indexOf(incident.status)
  const timeOf = (status) => {
    const h = (incident.history || []).find((x) => x.status === status)
    return h ? formatTime(h.at) : ''
  }
  return (
    <ol className="timeline">
      {STATUSES.map((s, i) => {
        const state = i < current || (i === current && s === 'Resolved') ? 'done' : i === current ? 'now' : 'todo'
        return (
          <li key={s} className={`tl tl--${state}`}>
            <span className="tl__dot">{state === 'done' ? <Check size={15} /> : i + 1}</span>
            <span className="tl__label">
              {s}
              <span className="tl__time">{timeOf(s) || (state === 'todo' ? 'Waiting' : '')}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}