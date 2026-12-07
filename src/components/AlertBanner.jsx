import { ALERT_LEVELS } from '../data/mockData.js'
import { useAlerts } from '../context/AlertsContext.jsx'
import { formatDate } from '../utils/time.js'
import '../pages/Alerts.css'

// The large "current alert level" banner, shared by the dashboard and the alerts page.
export default function AlertBanner() {
  const { alert } = useAlerts()
  const level = ALERT_LEVELS[alert.level]
  return (
    <section
      className={`alert-hero ${alert.level === 'RED' ? 'alert-hero--red' : ''}`}
      style={{ background: level.color }}
      role="status"
    >
      <div>
        <p className="alert-hero__small">Current alert level</p>
        <h1>{level.label}: {level.title}</h1>
        {alert.note && <p>{alert.note}</p>}
        <p className="alert-hero__action">{level.action}</p>
      </div>
      <div className="alert-hero__meta">
        <span>Issued {formatDate(alert.issuedAt)}</span>
        <span>{alert.issuedBy}</span>
      </div>
    </section>
  )
}
