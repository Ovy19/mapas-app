export default function Modal({ title, onClose, children, footer }) {
  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">{title}</div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        {children}
        {footer && <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>{footer}</div>}
      </div>
    </div>
  )
}
