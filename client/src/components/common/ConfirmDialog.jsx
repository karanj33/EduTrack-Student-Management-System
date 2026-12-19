import Modal from './Modal';

/** Confirmation dialog shown before destructive actions. */
const ConfirmDialog = ({ open, onClose, onConfirm, title, message, confirmLabel = 'Delete', loading = false }) => (
  <Modal open={open} onClose={onClose} title={title}>
    <p className="text-sm leading-relaxed text-slate-600">{message}</p>
    <div className="mt-6 flex justify-end gap-3">
      <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
        Cancel
      </button>
      <button type="button" className="btn-danger" onClick={onConfirm} disabled={loading}>
        {loading ? 'Please wait…' : confirmLabel}
      </button>
    </div>
  </Modal>
);

export default ConfirmDialog;
