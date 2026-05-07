import { useRef, useState, useEffect } from 'react'
import Modal from './Modal'

function fmt(n) { return (n || 0).toLocaleString('fr-FR') }

function formatDate(str) {
  if (!str) return '[date]'
  return new Date(str).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
}

// Remplace les tokens [xxx] par les vraies valeurs du document lié
function interpolate(body, doc, type) {
  if (!doc) return body
  let result = body

  if (type === 'facture') {
    result = result
      .replaceAll('[numero]',      doc.numero      ?? '[numero]')
      .replaceAll('[objet]',       doc.objet       ?? '[objet]')
      .replaceAll('[montant_ht]',  doc.montant_ht  ? fmt(doc.montant_ht) : '[montant]')
      .replaceAll('[date]',        formatDate(doc.date_facturation))
      .replaceAll('[adresse_client]', doc.adresse_client ?? '[adresse]')
      .replaceAll('[client_nom]',  doc.client_nom  ?? '[client]')
  }

  if (type === 'client') {
    result = result
      .replaceAll('[client_nom]',  doc.nom    ?? '[client]')
      .replaceAll('[email]',       doc.email  ?? '[email]')
      .replaceAll('[adresse]',     doc.adresse ?? '[adresse]')
  }

  return result
}

export default function MailModal({ mail, onClose, factures = [], clients = [] }) {
  const ref = useRef(null)
  const [copied, setCopied]     = useState(false)
  const [linkedDoc, setLinkedDoc] = useState(null)

  // Recalcule le body à chaque changement de document lié
  const body = interpolate(mail.body, linkedDoc, mail.linkedType)

  // Sync textarea quand le body change
  useEffect(() => {
    if (ref.current) ref.current.value = body
  }, [body])

  if (!mail) return null

  function copy() {
    navigator.clipboard.writeText(ref.current.value).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  function handleDocSelect(id) {
    if (!id) { setLinkedDoc(null); return }
    const list = mail.linkedType === 'facture' ? factures : clients
    setLinkedDoc(list.find(d => d.id === id) ?? null)
  }

  const listeDocs = mail.linkedType === 'facture' ? factures : clients

  return (
    <Modal
      title={mail.title}
      onClose={onClose}
      footer={[
        <button key="copy" className="btn btn-primary" onClick={copy}
          style={copied ? { background: 'var(--success)' } : {}}>
          {copied ? '✅ Copié !' : '📋 Copier le mail'}
        </button>,
        <button key="close" className="btn btn-ghost" onClick={onClose}>Fermer</button>,
      ]}
    >
      {/* Sélecteur de document lié */}
      {mail.linkedType && (
        <div style={{
          background: 'var(--accent-light)', border: '1.5px solid #c0d4ff',
          borderRadius: 10, padding: '12px 14px', marginBottom: 14,
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
            🔗 Lier un document — les champs se rempliront automatiquement
          </div>
          <select
            className="form-select"
            defaultValue=""
            onChange={e => handleDocSelect(e.target.value)}
          >
            <option value="">— Sélectionner {mail.linkedType === 'facture' ? 'une facture' : 'un client'} —</option>
            {listeDocs.map(d => (
              <option key={d.id} value={d.id}>
                {mail.linkedType === 'facture'
                  ? `${d.numero} — ${d.client_nom} — ${fmt(d.montant_ht)} €`
                  : d.nom}
              </option>
            ))}
          </select>

          {linkedDoc && (
            <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {mail.linkedType === 'facture' && (<>
                <Tag label="N°" value={linkedDoc.numero} />
                <Tag label="Client" value={linkedDoc.client_nom} />
                <Tag label="Montant" value={`${fmt(linkedDoc.montant_ht)} €`} />
                <Tag label="Date" value={formatDate(linkedDoc.date_facturation)} />
                {linkedDoc.objet && <Tag label="Objet" value={linkedDoc.objet} />}
              </>)}
              {mail.linkedType === 'client' && (<>
                <Tag label="Client" value={linkedDoc.nom} />
                {linkedDoc.email && <Tag label="Email" value={linkedDoc.email} />}
              </>)}
            </div>
          )}
        </div>
      )}

      {!mail.linkedType && (
        <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 12 }}>
          Personnalise les champs entre [crochets] avant d'envoyer.
        </p>
      )}

      <textarea
        ref={ref}
        defaultValue={body}
        style={{
          width: '100%', height: 260, background: 'var(--surface2)', border: '1.5px solid var(--border)',
          borderRadius: 9, padding: 14, fontSize: 13, color: 'var(--text)',
          fontFamily: "'DM Sans', sans-serif", resize: 'none', outline: 'none', lineHeight: 1.7,
        }}
      />
    </Modal>
  )
}

function Tag({ label, value }) {
  return (
    <div style={{
      display: 'flex', gap: 4, alignItems: 'center',
      background: '#fff', border: '1px solid #c0d4ff', borderRadius: 20,
      padding: '2px 10px', fontSize: 11,
    }}>
      <span style={{ color: 'var(--muted)' }}>{label}</span>
      <strong style={{ color: 'var(--accent)' }}>{value}</strong>
    </div>
  )
}
