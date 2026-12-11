const SECTIONS = [
  { title: 'Before leaving base', steps: ['Check that your radio and phone are charged.', 'Confirm the incident type, location, and urgency in the app.', 'Wear the required protective gear for the hazard.'] },
  { title: 'On the way', steps: ['Follow the route shown on Live Tracking. Use another road if it is flooded or blocked.', 'Tell the officer if the route is unsafe.', 'The app shows you as En Route while you travel.'] },
  { title: 'On scene', steps: ['Check the area is safe before approaching.', 'Help the most vulnerable people first: children, elderly, and persons with disabilities.', 'Direct families to the nearest open evacuation center.', 'The status changes to On Scene when you arrive.'] },
  { title: 'After the response', steps: ['Mark the incident Resolved only when the area is safe.', 'Report anything that needs follow-up to the officer.', 'Set yourself Available again on the dashboard.'] },
]

export default function InstructionsPage() {
  return (
    <div className="stack">
      <p className="note" style={{ margin: 0 }}>General response steps. Follow the barangay's official protocol where it differs.</p>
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