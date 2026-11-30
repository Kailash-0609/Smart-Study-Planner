export default function Alert({ type = 'danger', children, onClose }) {
  if (!children) return null;
  return (
    <div className={`alert alert-${type} d-flex justify-content-between align-items-start py-2`} role="alert">
      <span>{children}</span>
      {onClose && <button className="btn-close btn-sm" onClick={onClose} aria-label="Dismiss" />}
    </div>
  );
}
