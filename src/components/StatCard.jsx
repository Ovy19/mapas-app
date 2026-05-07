export default function StatCard({ label, value, unit, delta, deltaClass, accentLeft }) {
  return (
    <div className="card" style={accentLeft ? { borderLeft: `3px solid ${accentLeft}` } : {}}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">
        {value}
        {unit && <span className="stat-unit"> {unit}</span>}
      </div>
      {delta && <div className={`stat-delta ${deltaClass ?? ''}`}>{delta}</div>}
    </div>
  )
}
