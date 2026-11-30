// Bootstrap-styled modal controlled by React state (no Bootstrap JS needed).
export default function Modal({ title, onClose, children, footer }) {
  return (
    <>
      <div className="modal-backdrop fade show" />
      <div className="modal fade show d-block" tabIndex="-1" onClick={onClose}>
        <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable" onClick={(e) => e.stopPropagation()}>
          <div className="modal-content">
            <div className="modal-header"><h5 className="modal-title">{title}</h5><button className="btn-close" onClick={onClose} aria-label="Close" /></div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </div>
        </div>
      </div>
    </>
  );
}
