import { useState } from 'react'
import { useFactures } from '../hooks/useFactures'
import { useClients } from '../hooks/useClients'
import { generateInvoicePDF } from '../lib/pdf'
import { openCalendar } from '../lib/calendar'

const URSSAF_RATE = 0.221
const CFP_RATE    = 0.002
const LIGNE_VIDE  = { site: '', heures: '', taux: '' }

function fmt(n) { return (n || 0).toLocaleString('fr-FR') }

export default function Facturation() {
  const { factures, createFacture, updateStatut, getNextNumero, loading } = useFactures()
  const { clients } = useClients()

  const [form, setForm] = useState({
    client_nom: '', objet: '',
    date_facturation: new Date().toISOString().slice(0, 10),
    adresse_client: '', client_id: '',
  })
  const [lignes, setLignes] = useState([{ ...LIGNE_VIDE }])
  const [saving, setSaving]   = useState(false)
  const [success, setSuccess] = useState('')

  // Calcul total depuis toutes les lignes
  const ht     = lignes.reduce((acc, l) => acc + (parseFloat(l.heures) || 0) * (parseFloat(l.taux) || 0), 0)
  const urssaf = ht * URSSAF_RATE
  const cfp    = ht * CFP_RATE
  const net    = ht - urssaf - cfp

  function set(key, val) { setForm(prev => ({ ...prev, [key]: val })) }

  function setLigne(i, key, val) {
    setLignes(prev => prev.map((l, idx) => idx === i ? { ...l, [key]: val } : l))
  }

  function addLigne() { setLignes(prev => [...prev, { ...LIGNE_VIDE }]) }

  function removeLigne(i) {
    if (lignes.length === 1) return
    setLignes(prev => prev.filter((_, idx) => idx !== i))
  }

  function selectClient(id) {
    const c = clients.find(c => c.id === id)
    if (c) set('client_nom', c.nom)
    set('client_id', id)
  }

  async function handleCreate() {
    if (!form.client_nom || !ht) return
    setSaving(true)
    setSuccess('')
    try {
      const lignesValides = lignes.filter(l => l.site || l.heures || l.taux)
      const newFacture = await createFacture({
        ...form,
        heures: lignes.reduce((acc, l) => acc + (parseFloat(l.heures) || 0), 0),
        taux: null,
        montant_ht: ht,
        lignes: lignesValides,
        client_id: form.client_id || null,
      })
      setSuccess(`Facture ${newFacture.numero} créée !`)
      setForm(prev => ({ ...prev, client_nom: '', objet: '', adresse_client: '', client_id: '' }))
      setLignes([{ ...LIGNE_VIDE }])
    } finally {
      setSaving(false)
    }
  }

  function handlePDF(facture) { generateInvoicePDF(facture) }

  function handleEmail(facture) {
    const sujet = encodeURIComponent(`Facture ${facture.numero} — ${facture.objet || 'Formation'}`)
    const corps = encodeURIComponent(
`Bonjour,

Veuillez trouver ci-joint la facture ${facture.numero} d'un montant de ${fmt(facture.montant_ht)} € relative à la formation "${facture.objet || ''}".

Règlement à effectuer sous 30 jours par virement aux coordonnées indiquées sur la facture.

Cordialement,
ASHUNTER`
    )
    window.open(`mailto:?subject=${sujet}&body=${corps}`)
  }

  const nextNumero = getNextNumero()

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Nouvelle facture</div>
          <div className="page-sub">Ajoute autant de sites que nécessaire — chacun avec son taux horaire</div>
        </div>
      </div>

      {success && (
        <div className="alert" style={{ background: 'var(--success-light)', borderColor: '#a3d9be', color: 'var(--success)' }}>
          ✅ {success}
        </div>
      )}

      <div className="grid-2">
        {/* Formulaire */}
        <div className="card">
          <span className="stitle">Client &amp; prestation</span>

          {clients.length > 0 && (
            <div className="form-group">
              <label className="form-label">Client existant</label>
              <select className="form-select" value={form.client_id} onChange={e => selectClient(e.target.value)}>
                <option value="">— Sélectionner ou saisir manuellement —</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
              </select>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Nom du client</label>
            <input className="form-input" placeholder="Nom de l'école / organisme"
              value={form.client_nom} onChange={e => set('client_nom', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Objet de la formation</label>
            <input className="form-input" placeholder="ex: Formation bureautique — Mai 2026"
              value={form.objet} onChange={e => set('objet', e.target.value)} />
          </div>

          {/* Lignes multi-sites */}
          <span className="stitle" style={{ marginTop: 20 }}>Sites &amp; taux horaires</span>

          {lignes.map((ligne, i) => (
            <div key={i} style={{
              background: 'var(--surface2)', borderRadius: 10, padding: '12px 14px',
              marginBottom: 8, border: '1.5px solid var(--border)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 1 }}>
                  Site {i + 1}
                </span>
                {lignes.length > 1 && (
                  <button onClick={() => removeLigne(i)} style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--warn)', fontSize: 16, lineHeight: 1,
                  }}>×</button>
                )}
              </div>
              <div className="form-group" style={{ marginBottom: 8 }}>
                <input className="form-input" placeholder="Nom du site (ex: Cergy, Enghin…)"
                  value={ligne.site} onChange={e => setLigne(i, 'site', e.target.value)} />
              </div>
              <div className="form-row">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Heures</label>
                  <input className="form-input" type="number" placeholder="14"
                    value={ligne.heures} onChange={e => setLigne(i, 'heures', e.target.value)} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Taux (€/h)</label>
                  <input className="form-input" type="number" placeholder="80"
                    value={ligne.taux} onChange={e => setLigne(i, 'taux', e.target.value)} />
                </div>
              </div>
              {ligne.heures && ligne.taux && (
                <div style={{ marginTop: 8, fontSize: 12, color: 'var(--success)', fontWeight: 600 }}>
                  = {fmt((parseFloat(ligne.heures) || 0) * (parseFloat(ligne.taux) || 0))} €
                </div>
              )}
            </div>
          ))}

          <button className="btn btn-ghost" style={{ width: '100%', marginBottom: 16 }} onClick={addLigne}>
            + Ajouter un site
          </button>

          <div className="form-group">
            <label className="form-label">Date de facturation</label>
            <input className="form-input" type="date"
              value={form.date_facturation} onChange={e => set('date_facturation', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Adresse client</label>
            <input className="form-input" placeholder="Adresse complète"
              value={form.adresse_client} onChange={e => set('adresse_client', e.target.value)} />
          </div>
        </div>

        {/* Récap */}
        <div className="card">
          <span className="stitle">Récapitulatif automatique</span>
          <div className="urssaf-box">
            <div className="urssaf-title">💰 Calcul en temps réel</div>

            {/* Détail par site */}
            {lignes.filter(l => l.heures && l.taux).map((l, i) => (
              <div key={i} className="urssaf-line" style={{ fontSize: 12 }}>
                <span style={{ color: 'var(--text)' }}>{l.site || `Site ${i + 1}`} ({l.heures}h × {l.taux}€)</span>
                <span style={{ color: 'var(--text)' }}>{fmt((parseFloat(l.heures) || 0) * (parseFloat(l.taux) || 0))} €</span>
              </div>
            ))}

            {lignes.filter(l => l.heures && l.taux).length > 1 && (
              <div style={{ height: 1, background: 'var(--border)', margin: '8px 0' }} />
            )}

            <div className="urssaf-line">
              <span>Total HT</span>
              <strong style={{ color: 'var(--text)' }}>{ht ? `${fmt(ht)} €` : '— €'}</strong>
            </div>
            <div className="urssaf-line">
              <span>Urssaf (22,1%)</span>
              <span style={{ color: 'var(--warn)' }}>{ht ? `- ${fmt(Math.round(urssaf))} €` : '— €'}</span>
            </div>
            <div className="urssaf-line">
              <span>CFP (0,2%)</span>
              <span style={{ color: 'var(--warn)' }}>{ht ? `- ${fmt(Math.round(cfp))} €` : '— €'}</span>
            </div>
            <div className="urssaf-line total">
              <span>Reste net 💚</span>
              <span style={{ color: 'var(--success)' }}>{ht ? `${fmt(Math.round(net))} €` : '— €'}</span>
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <span className="stitle">Numéro auto-généré</span>
            <div className="numero-badge">{nextNumero}</div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button
              className="btn btn-primary" style={{ flex: 1 }}
              onClick={handleCreate}
              disabled={saving || !form.client_nom || !ht}
            >
              {saving ? 'Enregistrement…' : '💾 Enregistrer'}
            </button>
          </div>
        </div>
      </div>

      {/* Historique */}
      <span className="stitle">Historique des factures</span>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>N°</th><th>Client</th><th>Sites</th><th>Montant HT</th>
              <th>Urssaf déduit</th><th>Net perçu</th><th>Statut</th><th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="loading">Chargement…</td></tr>
            ) : factures.map(f => {
              const u = (f.montant_ht || 0) * (URSSAF_RATE + CFP_RATE)
              const n = (f.montant_ht || 0) - u
              const lignesF = Array.isArray(f.lignes) ? f.lignes : []
              return (
                <tr key={f.id}>
                  <td style={{ fontWeight: 600, color: 'var(--accent)' }}>{f.numero}</td>
                  <td>{f.client_nom}</td>
                  <td style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {lignesF.length > 0
                      ? lignesF.map(l => l.site || '—').join(', ')
                      : '—'}
                  </td>
                  <td><strong>{fmt(f.montant_ht)} €</strong></td>
                  <td style={{ color: 'var(--warn)' }}>{fmt(Math.round(u))} €</td>
                  <td style={{ color: 'var(--success)', fontWeight: 600 }}>{fmt(Math.round(n))} €</td>
                  <td>
                    <span
                      className={`pill ${f.statut === 'Payée' ? 'pill-green' : 'pill-orange'}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => updateStatut(f.id, f.statut === 'Payée' ? 'En attente' : 'Payée')}
                      title="Cliquer pour changer le statut"
                    >
                      {f.statut}
                    </span>
                  </td>
                  <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button className="btn btn-ghost" style={{ padding: '5px 12px', fontSize: 12 }}
                      onClick={() => handlePDF(f)}>📄 PDF</button>
                    <button className="btn btn-ghost" style={{ padding: '5px 12px', fontSize: 12 }}
                      onClick={() => handleEmail(f)}>📧 Mail</button>
                    {f.statut !== 'Payée' && (
                      <button className="btn btn-ghost" style={{ padding: '5px 12px', fontSize: 12 }}
                        title="Ajouter un rappel de paiement dans Google Calendar"
                        onClick={() => openCalendar({
                          title: `💰 Relance paiement — ${f.client_nom} (${f.numero})`,
                          date: f.date_facturation,
                          description: `Facture ${f.numero} de ${f.montant_ht} € HT — à réclamer si non reçu.\nClient : ${f.client_nom}`,
                          duration: 30,
                        })}>📅 Rappel</button>
                    )}
                  </td>
                </tr>
              )
            })}
            {!loading && factures.length === 0 && (
              <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--muted)', padding: 20 }}>
                Aucune facture pour l'instant
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
