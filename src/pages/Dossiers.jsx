import { useState } from 'react'
import { useDossiers } from '../hooks/useDossiers'
import DossierModal from '../components/DossierModal'

export default function Dossiers() {
  const { dossiers, loading, toggleDocument } = useDossiers()
  const [selected, setSelected] = useState(null)

  function openDossier(d) { setSelected(d) }
  function closeDossier()  { setSelected(null) }

  async function handleToggle(docId, done) {
    await toggleDocument(docId, done)
    // Update selected locally for immediate feedback
    setSelected(prev => prev ? {
      ...prev,
      documents: prev.documents.map(d => d.id === docId ? { ...d, done } : d),
    } : null)
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Mes Dossiers</div>
          <div className="page-sub">Clique sur un dossier pour voir la checklist et uploader des documents</div>
        </div>
      </div>

      {loading ? (
        <div className="loading">Chargement des dossiers…</div>
      ) : (
        <div className="dossier-grid">
          {dossiers.map(d => {
            const docs  = d.documents ?? []
            const done  = docs.filter(x => x.done).length
            const total = docs.length
            const pct   = total ? (done / total) * 100 : 0
            const complet = done === total && total > 0

            return (
              <div key={d.id} className="dossier-card" onClick={() => openDossier(d)}>
                <span className={`dossier-tag ${complet ? 'tag-complet' : 'tag-incomplet'}`}>
                  {complet ? 'Complet' : 'Incomplet'}
                </span>
                <div className="dossier-icon">{d.icon}</div>
                <div className="dossier-name">{d.nom}</div>
                <div className="dossier-count">{done} / {total} documents fournis</div>
                <div className="dossier-bar">
                  <div className="dossier-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}

          {dossiers.length === 0 && (
            <div className="card" style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--muted)', padding: 40 }}>
              Aucun dossier — à créer via Supabase avec le seed dans schema.sql
            </div>
          )}
        </div>
      )}

      {selected && (
        <DossierModal
          dossier={selected}
          onClose={closeDossier}
          onToggle={handleToggle}
        />
      )}
    </div>
  )
}
