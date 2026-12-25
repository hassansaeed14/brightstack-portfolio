// A section that a later build step will make work. It says what is coming, and shows no fake data.
export default function Upcoming({ section }) {
  return (
    <div className="upcoming">
      <p className="eyebrow-step">Arrives in build step {section.step}</p>
      <h1>{section.label}</h1>
      <p className="lead">{section.blurb}</p>
      <a className="btn" href="#/overview">See build progress</a>
    </div>
  )
}
