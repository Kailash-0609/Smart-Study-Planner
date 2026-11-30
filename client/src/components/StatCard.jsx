export default function StatCard({ icon, label, value, color = '#0f766e' }) {
  return (
    <div className="card stat h-100" style={{ '--c': color }}>
      <div className="card-body d-flex align-items-center gap-3 py-3">
        <i className={`bi ${icon} fs-3`} style={{ color }} />
        <div><div className="num">{value}</div><div className="small text-secondary">{label}</div></div>
      </div>
    </div>
  );
}
