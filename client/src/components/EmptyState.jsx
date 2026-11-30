export default function EmptyState({ icon = 'bi-inbox', title, text, children }) {
  return (
    <div className="empty">
      <i className={`bi ${icon}`} />
      <div className="fw-semibold">{title}</div>
      {text && <div className="small mb-2">{text}</div>}
      {children}
    </div>
  );
}
