import { useState } from 'react'
import Modal from './Modal'

const TYPES_ETABLISSEMENT = [
  'École primaire', 'Collège', 'Lycée', 'BTS / Université',
  'Centre de formation', 'Entreprise', 'Organisme', 'Autre',
]

const DEFAULT_CHECKLIST = [
  // Ce qu'on envoie à l'école
  { id: 'convention',    label: 'Convention de formation',          direction: 'envoyer',  done: false },
  { id: 'programme',     label: 'Programme détaillé des modules',   direction: 'envoyer',  done: false },
  { id: 'attestation',   label: 'Attestation de fin de formation',  direction: 'envoyer',  done: false },
  // Ce que l'école nous envoie / ce qu'on doit fournir à l'organisme
  { id: 'emargement',    label: "Feuilles d'émargement signées",    direction: 'recevoir', done: false },
  // Documents à fournir à l'organisme de formation (Ascencia, etc.)
  { id: 'cni',           label: "Copie CNI",                        direction: 'recevoir', done: false },
  { id: 'diplomes',      label: "Copie des Diplômes obtenus",       direction: 'recevoir', done: false },
  { id: 'cv_opqf',       label: "CV OPQF",                          direction: 'recevoir', done: false },
  { id: 'rib',           label: "RIB de la société",                direction: 'recevoir', done: false },
  { id: 'casier',        label: "Extrait Casier Judiciaire n°3 (< 3 mois)", direction: 'recevoir', done: false },
  { id: 'rc_pro',        label: "Responsabilité Civile Professionnelle", direction: 'recevoir', done: false },
  { id: 'sirene',        label: "Avis de situation SIRENE (fiche INSEE)", direction: 'recevoir', done: false },
  { id: 'nda',           label: "Récépissé Numéro d'activité (NDA)", direction: 'recevoir', done: false },
  { id: 'bpf',           label: "Bilan Pédagogique et Financier",   direction: 'recevoir', done: false },
  { id: 'urssaf_jan',    label: "Attestation vigilance URSSAF (Janvier)", direction: 'recevoir', done: false },
  { id: 'urssaf_jul',    label: "Attestation vigilance URSSAF (Juillet)", direction: 'recevoir', done: false },
]

function fmt(n) { return (n || 0).toLocaleString('fr-FR') }

export default function ClientModal({ client, onClose, onSave, factures = [] }) {
  // Toujours partir de DEFAULT_CHECKLIST, mais récupérer l'état done sauvegardé
  const savedMap = Object.fromEntries((client.admin_checklist ?? []).map(t => [t.id, t.done]))
  const checklist = DEFAULT_CHECKLIST.map(t => ({ ...t, done: savedMap[t.id] ?? false }))

  const [form, setForm] = useState({
    contact_nom:       client.contact_nom       ?? '',
    contact_tel:       client.contact_tel       ?? '',
    adresse:           client.adresse           ?? '',
    email:             client.email             ?? '',
    type_etablissement:client.type_etablissement ?? 'École',
    notes:             client.notes             ?? '',
    statut:            client.statut            ?? 'Actif',
  })
  const [tasks, setTasks] = useState(checklist)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState('info') // 'info' | 'admin'

  function set(k, v) { setForm(prev => ({ ...prev, [k]: v })) }

  function toggleTask(id) {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t))
  }

  async function handleSave() {
    setSaving(true)
    await onSave(client.id, { ...form, admin_checklist: tasks })
    setSaving(false)
    onClose()
  }

  // Factures de ce client
  const facturesClient = factures.filter(f =>
    f.client_id === client.id || f.client_nom === client.nom
  )
  const caTotal = facturesClient.reduce((acc, f) => acc + (f.montant_ht || 0), 0)

  const envoyer       = tasks.filter(t => t.direction === 'envoyer')
  const recevoirEcole = tasks.filter(t => t.direction === 'recevoir' && ['emargement'].includes(t.id))
  const docsOrganisme = tasks.filter(t => t.direction === 'recevoir' && !['emargement'].includes(t.id))
  const adminOk  = tasks.filter(t => t.done).length
  const adminTotal = tasks.length

  return (
    <Modal
      title={`${client.nom}`}
      onClose={onClose}
      footer={[
        <button key="save" className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Enregistrement…' : '💾 Sauvegarder'}
        </button>,
        <button key="close" className="btn btn-ghost" onClick={onClose}>Fermer</button>,
      ]}
    >
      {/* KPIs rapides */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 16 }}>
        <div style={{ background: 'var(--accent-light)', borderRadius: 10, padding: '10px 12px', textAlign: 'center' }}>
          <div style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>CA total</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--accent)', fontFamily: 'Syne' }}>{fmt(caTotal)} €</div>
        </div>
        <div style={{ background: 'var(--surface2)', borderRadius: 10, padding: '10px 12px', textAlign: 'center' }}>
          <div style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>Factures</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)', fontFamily: 'Syne' }}>{facturesClient.length}</div>
        </div>
        <div style={{
          background: adminOk === adminTotal ? 'var(--success-light)' : 'var(--warn-light)',
          borderRadius: 10, padding: '10px 12px', textAlign: 'center',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: adminOk === adminTotal ? 'var(--success)' : 'var(--warn)' }}>Admin</div>
          <div style={{ fontSize: 18, fontWeight: 800, fontFamily: 'Syne', color: adminOk === adminTotal ? 'var(--success)' : 'var(--warn)' }}>
            {adminOk}/{adminTotal}
          </div>
        </div>
      </div>

      {/* Onglets */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
        {['info', 'admin'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            flex: 1, padding: '8px', borderRadius: 9, fontSize: 12, fontWeight: 600,
            cursor: 'pointer', border: 'none', fontFamily: 'DM Sans',
            background: tab === t ? 'var(--accent)' : 'var(--surface2)',
            color: tab === t ? '#fff' : 'var(--muted)',
          }}>
            {t === 'info' ? '👤 Informations' : '✅ Admin'}
          </button>
        ))}
      </div>

      {/* Onglet Infos */}
      {tab === 'info' && (
        <>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Type d'établissement</label>
              <select className="form-select" value={form.type_etablissement} onChange={e => set('type_etablissement', e.target.value)}>
                {TYPES_ETABLISSEMENT.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Statut</label>
              <select className="form-select" value={form.statut} onChange={e => set('statut', e.target.value)}>
                {['Actif', 'Relance', 'Inactif'].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Nom du contact</label>
              <input className="form-input" placeholder="Mme Dupont" value={form.contact_nom} onChange={e => set('contact_nom', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Téléphone</label>
              <input className="form-input" placeholder="06 XX XX XX XX" value={form.contact_tel} onChange={e => set('contact_tel', e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" type="email" placeholder="contact@ecole.fr" value={form.email} onChange={e => set('email', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Adresse</label>
            <input className="form-input" placeholder="Adresse complète" value={form.adresse} onChange={e => set('adresse', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Notes libres</label>
            <textarea className="form-input" placeholder="Remarques, contexte, informations utiles…"
              value={form.notes} onChange={e => set('notes', e.target.value)}
              style={{ height: 80, resize: 'none', lineHeight: 1.6 }} />
          </div>

          {facturesClient.length > 0 && (
            <>
              <span className="stitle">Historique factures</span>
              {facturesClient.map(f => (
                <div key={f.id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '8px 12px', background: 'var(--surface2)', borderRadius: 8, marginBottom: 6, fontSize: 13,
                }}>
                  <span style={{ fontWeight: 600, color: 'var(--accent)' }}>{f.numero}</span>
                  <span style={{ color: 'var(--muted)', fontSize: 12 }}>
                    {f.date_facturation ? new Date(f.date_facturation).toLocaleDateString('fr-FR') : '—'}
                  </span>
                  <span style={{ fontWeight: 700 }}>{fmt(f.montant_ht)} €</span>
                  <span className={`pill ${f.statut === 'Payée' ? 'pill-green' : 'pill-orange'}`}>{f.statut}</span>
                </div>
              ))}
            </>
          )}
        </>
      )}

      {/* Onglet Admin */}
      {tab === 'admin' && (
        <>
          {/* Documents à envoyer à l'école */}
          <div style={{ marginBottom: 16 }}>
            <div style={{
              fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1,
              color: 'var(--accent)', marginBottom: 8,
            }}>
              📤 On envoie à l'école
            </div>
            {envoyer.map(task => (
              <TaskRow key={task.id} task={task} onToggle={() => toggleTask(task.id)} />
            ))}
          </div>

          {/* Documents reçus de l'école */}
          {recevoirEcole.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={{
                fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1,
                color: 'var(--success)', marginBottom: 8,
              }}>
                📥 L'école nous envoie
              </div>
              {recevoirEcole.map(task => (
                <TaskRow key={task.id} task={task} onToggle={() => toggleTask(task.id)} />
              ))}
            </div>
          )}

          {/* Documents à fournir à l'organisme */}
          {docsOrganisme.length > 0 && (
            <div>
              <div style={{
                fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1,
                color: '#b07800', marginBottom: 8,
              }}>
                🏢 Documents à fournir à l'organisme
              </div>
              {docsOrganisme.map(task => (
                <TaskRow key={task.id} task={task} onToggle={() => toggleTask(task.id)} />
              ))}
            </div>
          )}

          <div className="tip-box" style={{ marginTop: 16 }}>
            💡 Les cases cochées sont sauvegardées avec le bouton "Sauvegarder" en bas.
          </div>
        </>
      )}
    </Modal>
  )
}

function TaskRow({ task, onToggle }) {
  return (
    <div className="doc-item" style={{ marginBottom: 8 }}>
      <div
        className={`doc-check ${task.done ? 'done' : ''}`}
        onClick={onToggle}
      >
        {task.done ? '✓' : ''}
      </div>
      <span className="doc-name" style={{ textDecoration: task.done ? 'line-through' : 'none', color: task.done ? 'var(--muted)' : 'var(--text)' }}>
        {task.label}
      </span>
      <span style={{
        fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
        background: task.done ? 'var(--success-light)' : 'var(--surface2)',
        color: task.done ? 'var(--success)' : 'var(--muted)',
      }}>
        {task.done ? '✓ Fait' : 'En attente'}
      </span>
    </div>
  )
}
