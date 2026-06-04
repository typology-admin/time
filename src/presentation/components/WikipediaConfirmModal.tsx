export interface WikipediaConfirmModalProps {
  open: boolean
  title: string
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function WikipediaConfirmModal({
  open,
  title,
  loading = false,
  onConfirm,
  onCancel,
}: WikipediaConfirmModalProps) {
  if (!open) return null

  return (
    <div className="timeline-modal-root" role="presentation" onClick={onCancel}>
      <div
        className="timeline-glass-panel timeline-confirm-panel"
        role="alertdialog"
        aria-labelledby="wikipedia-confirm-title"
        aria-describedby="wikipedia-confirm-desc"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="timeline-glass-panel-header">
          <h2 id="wikipedia-confirm-title" className="timeline-nav-title">
            Wikipedia
          </h2>
        </div>
        <p id="wikipedia-confirm-desc" className="timeline-confirm-body">
          Do you want to know more about <strong>{title}</strong> on Wikipedia?
        </p>
        <div className="timeline-confirm-actions">
          <button
            type="button"
            className="timeline-nav-btn timeline-confirm-btn"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="timeline-nav-btn timeline-confirm-btn timeline-confirm-btn--primary"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Opening…' : 'Open Wikipedia'}
          </button>
        </div>
      </div>
    </div>
  )
}
