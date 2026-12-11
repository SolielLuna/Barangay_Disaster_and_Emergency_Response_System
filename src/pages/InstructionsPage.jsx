import './Auth.css'

const SECTIONS = [
  { title: 'Before leaving base', steps: ['Check that your radio and phone are charged.', 'Confirm the incident type, location, and urgency in the app.', 'Wear the required protective gear for the hazard.'] },
  { title: 'On the way', steps: ['Use the main road unless it is flooded or blocked.', 'Tell the officer if the route is unsafe.', 'Mark yourself En Route so the barangay can see you are moving.'] },
  { title: 'On scene', steps: ['Check the area is safe before approaching.', 'Help the most vulnerable people first: children, elderly, and persons with disabilities.', 'Direct families to the nearest open evacuation center.', 'Update the status to On Scene when you arrive.'] },
  { title: 'After the response', steps: ['Mark the incident Resolved only when the area is safe.', 'Report anything that needs follow-up to the officer.', 'Set yourself Available again.'] },
]

export default function InstructionsPage() {
  return (
    <div className="stack">
      <div className="sim-note" style={{ background: '#fff7e0', border: '1px solid #f0d98a', borderRadius: 8, padding: '10px 14px', fontSize: 14 }}>
        Sample instructions for demonstration. Replace them with your barangay's official protocol.
      </div>
      <div className="grid-2">
        {SECTIONS.map((s) => (
          <section className="card" key={s.title}>
            <h3 className="card__title">{s.title}</h3>
            <ul className="steps">{s.steps.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
        ))}
      </div>
    </div>
  )
}
