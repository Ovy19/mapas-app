import Modal from './Modal'

export default function DossierModal({ dossier, onClose, onToggle }) {
  if (!dossier) return null
  const docs  = dossier.documents ?? []
  const done  = docs.filter(d => d.done).length
  const total = docs.length
  const pct   = total ? Math.round((done / total) * 100) : 0

  return (
    <Modal title={`${dossier.icon ?? '📁'} ${dossier.nom}`} onClose={onClose}>
      {/* Progress bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <div style={{ flex: 1, height: 6, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
          <div style={{
            height: '100%', width: `${pct}%`, borderRadius: 4,
            background: pct === 100 ? 'var(--success)' : 'var(--accent)',
          }} />
        </div>
        <span style={{ fontSize: 12, fontWeight: 700, color: pct === 100 ? 'var(--success)' : 'var(--accent)' }}>
          {done}/{total}
        </span>
      </div>

      {docs.map(doc => (
        <div key={doc.id} className="doc-item">
          <div
            className={`doc-check ${doc.done ? 'done' : ''}`}
            onClick={() => onToggle(doc.id, !doc.done)}
          >
            {doc.done ? '✓' : ''}
          </div>
          <span className="doc-name">{doc.nom}</span>
          <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600, cursor: 'pointer' }}>
            {doc.done ? '📄 Voir' : '⬆️ Upload'}
          </span>
        </div>
      ))}

      <div className="tip-box">
        💡 En version finale : glisse un fichier ici → classé automatiquement dans le bon dossier
      </div>
    </Modal>
  )
}
