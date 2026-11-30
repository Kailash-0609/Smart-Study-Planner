import Modal from './Modal';

// Asks for confirmation before deleting important records.
export default function ConfirmModal({ title = 'Are you sure?', message, confirmText = 'Delete', onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel} footer={<>
      <button className="btn btn-light" onClick={onCancel}>Cancel</button>
      <button className="btn btn-danger" onClick={onConfirm}>{confirmText}</button>
    </>}>
      <p className="mb-0">{message}</p>
    </Modal>
  );
}
