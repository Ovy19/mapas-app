import { useState } from 'react'
import { useClients } from '../hooks/useClients'
import { useFactures } from '../hooks/useFactures'
import Modal from '../components/Modal'
import ClientModal from '../components/ClientModal'

function fmt(n) { return (n || 0).toLocaleString('fr-FR') }

const DEFAULT_CHECKLIST = [
  { id: 'convention',  label: 'Convention de formation',        direction: 'envoyer',  done: false },
  { id: 'programme',   label: 'Programme de formation',         direction: 'envoyer',  done: false },
  { id: 'emargement',  label: "Feuilles d'émargement",          direction: 'recevoir', done: false },
  { id: 'attestation', label: 'Attestation de fin de formation', direction: 'envoyer',  done: false },
]

export default function Clients() {
  const { clients, loading, createClient, updateClient } = useClients()
  const { factures } = useFactures()

  const [showCreate, setShowCreate] = useState(false)
  const [selected, setSelected]     = useState(null)
  const [form, setForm] = useState({ nom: '', type_etablissement: 'École', statut: 'Actif' })
  const [saving, setSaving] = useState(false)

  function set(k, v) { setForm(prev => ({ ...prev, [k]: v })) }

  async function handleCreate(e) {
    e.preventDefault()
    setSaving(true)
    await createClient({ ...form, admin_checklist: DEFAULT_CHECKLIST })
    setSaving(false)
    setShowCreate(false)
    setForm({ nom: '', type_etablissement: 'École', statut: 'Actif' })
  }

  // Indicateur admin : nb de tâches faites / total
  function adminProgress(client) {
    const tasks = client.admin_checklist ?? DEFAULT_CHECKLIST
    const done  = tasks.filter(t => t.done).length
    return { done, total: tasks.length }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Clients &amp; Contrats</div>
          <div className="page-sub">Clique sur un client pour voir sa fiche complète et son suivi admin</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Nouveau client</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Client</th>
              <th>Type</th>
              <th>Contact</th>
              <th>CA total</th>
              <th>Admin</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="loading">Chargement…</td></tr>
            ) : clients.map(c => {
              const { done, total } = adminProgress(c)
              const adminComplet = done === total
              return (
                <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => setSelected(c)}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{c.nom}</div>
                    {c.contact_nom && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.contact_nom}</div>}
                  </td>
                  <td>
                    <span className="pill pill-blue">{c.type_etablissement ?? c.type}</span>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {c.contact_tel || '—'}
                  </td>
                  <td><strong>{fmt(c.ca_total)} €</strong></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 50, height: 5, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                        <div style={{
                          height: '100%', borderRadius: 4,
                          width: `${total ? (done / total) * 100 : 0}%`,
                          background: adminComplet ? 'var(--success)' : 'var(--accent)',
                        }} />
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, color: adminComplet ? 'var(--success)' : 'var(--muted)' }}>
                        {done}/{total}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={`pill ${c.statut === 'Actif' ? 'pill-green' : c.statut === 'Relance' ? 'pill-orange' : 'pill-gray'}`}>
                      {c.statut}
                    </span>
                  </td>
                </tr>
              )
            })}
            {!loading && clients.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 20 }}>
                Aucun client — clique sur + Nouveau client
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modale création */}
      {showCreate && (
        <Modal title="➕ Nouveau client" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label className="form-label">Nom</label>
              <input className="form-input" placeholder="École / Organisme"
                value={form.nom} onChange={e => set('nom', e.target.value)} required />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Type d'établissement</label>
                <select className="form-select" value={form.type_etablissement} onChange={e => set('type_etablissement', e.target.value)}>
                  {['École primaire','Collège','Lycée','BTS / Université','Centre de formation','Entreprise','Organisme','Autre'].map(t =>
                    <option key={t}>{t}</option>
                  )}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Statut</label>
                <select className="form-select" value={form.statut} onChange={e => set('statut', e.target.value)}>
                  {['Actif','Relance','Inactif'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={saving}>
              {saving ? 'Enregistrement…' : '✅ Créer le client'}
            </button>
          </form>
        </Modal>
      )}

      {/* Modale fiche client */}
      {selected && (
        <ClientModal
          client={selected}
          factures={factures}
          onClose={() => setSelected(null)}
          onSave={async (id, payload) => {
            await updateClient(id, payload)
            setSelected(null)
          }}
        />
      )}
    </div>
  )
}
