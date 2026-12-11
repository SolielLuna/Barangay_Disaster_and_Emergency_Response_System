import { Link } from 'react-router-dom'
import { Hammer } from 'lucide-react'

export default function Placeholder({ title, phase }) {
  return (
    <div className="card empty">
      <Hammer size={36} />
      <h1>{title}</h1>
      {phase ? <p>This page will be built in Phase {phase}.</p> : <p>This page does not exist.</p>}
      <Link to="/" className="btn">Back to dashboard</Link>
    </div>
  )
}
