import { useState } from 'react'
import { useProspects } from '../hooks/useProspects'
import Modal from '../components/Modal'
import ProspectModal from '../components/ProspectModal'
import { openCalendar } from '../lib/calendar'

const TEMP_CONFIG = {
  Chaud: { emoji: '🔥', color: '#e05c00', bg: '#fff3ec' },
  Tiède: { emoji: '🌡️', color: '#b07800', bg: '#fffbe6' },
  Froid: { emoji: '🧊', color: '#0052cc', bg: '#e8f0ff' },
}

const STATUT_CONFIG = {
  'À contacter':   { color: 'var(--muted)',   bg: 'var(--surface2)' },
  'Contacté':      { color: 'var(--accent)',  bg: 'var(--accent-light)' },
  'En discussion': { color: '#b07800',        bg: '#fffbe6' },
  'Converti':      { color: 'var(--success)', bg: 'var(--success-light)' },
  'Perdu':         { color: 'var(--warn)',    bg: 'var(--warn-light)' },
}

const TYPES = ['École primaire','Collège','Lycée','BTS / Université','Centre de formation','Entreprise','Organisme','Autre']

function formatDate(str) {
  if (!str) return '—'
  const d = new Date(str)
  const today = new Date()
  const diff = Math.ceil((d - today) / (1000*60*60*24))
  const label = d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
  if (diff < 0)  return { text: label, color: 'var(--warn)',    suffix: ` (${Math.abs(diff)}j de retard)` }
  if (diff === 0) return { text: label, color: 'var(--warn)',   suffix: " (aujourd'hui !)" }
  if (diff <= 7)  return { text: label, color: '#b07800',       suffix: ` (dans ${diff}j)` }
  return { text: label, color: 'var(--muted)', suffix: '' }
}

export default function Prospects() {
  const { prospects, loading, createProspect, updateProspect, addHistorique, aRelancer } = useProspects()
  const [filtre, setFiltre]     = useState('Tous')
  const [selected, setSelected] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    nom: '', contact_nom: '', contact_tel: '', email: '', siret: '',
    type_etablissement: 'École primaire',
    temperature: 'Froid', statut: 'À contacter',
    date_relance: '', notes: '',
  })
  const [saving, setSaving]       = useState(false)
  const [siretLoading, setSiretLoading] = useState(false)
  const [siretError, setSiretError]     = useState('')

  function set(k, v) { setForm(prev => ({ ...prev, [k]: v })) }

  async function lookupSiret(siret) {
    const clean = siret.replace(/\s/g, '')
    if (clean.length !== 14) { setSiretError('Le SIRET doit contenir 14 chiffres'); return }
    setSiretLoading(true)
    setSiretError('')
    try {
      const res  = await fetch(`https://recherche-entreprises.api.gouv.fr/search?q=${clean}&per_page=1`)
      const json = await res.json()
      const r    = json.results?.[0]
      if (!r) { setSiretError('Aucun établissement trouvé'); return }
      const siege = r.siege ?? {}
      const adresse = [siege.adresse, siege.code_postal, siege.commune].filter(Boolean).join(', ')
      setForm(prev => ({
        ...prev,
        nom:     r.nom_complet ?? prev.nom,
        adresse: adresse || prev.adresse,
        siret:   clean,
      }))
    } catch {
      setSiretError('Erreur lors de la recherche — vérifie ta connexion')
    } finally {
      setSiretLoading(false)
    }
  }

  async function handleCreate(e) {
    e.preventDefault()
    setSaving(true)
    await createProspect({ ...form, date_premier_contact: new Date().toISOString().slice(0, 10) })
    setSaving(false)
    setShowCreate(false)
    setForm({ nom: '', contact_nom: '', contact_tel: '', email: '', siret: '', type_etablissement: 'École primaire', temperature: 'Froid', statut: 'À contacter', date_relance: '', notes: '' })
    setSiretError('')
  }

  const filtres = ['Tous', 'Chaud', 'Tiède', 'Froid', 'En discussion', 'Converti']
  const prospectsFiltres = prospects.filter(p => {
    if (filtre === 'Tous') return !['Converti','Perdu'].includes(p.statut)
    if (['Chaud','Tiède','Froid'].includes(filtre)) return p.temperature === filtre
    return p.statut === filtre
  })

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Prospects</div>
          <div className="page-sub">Suivi de tes opportunités — chaud, tiède, froid</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Nouveau prospect</button>
      </div>

      {/* Alerte relances */}
      {aRelancer.length > 0 && (
        <div className="alert">
          ⏰ {aRelancer.length} prospect{aRelancer.length > 1 ? 's' : ''} à relancer aujourd'hui —{' '}
          <strong>{aRelancer.map(p => p.nom).join(', ')}</strong>
        </div>
      )}

      {/* KPIs */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        {['Chaud','Tiède','Froid'].map(temp => {
          const count = prospects.filter(p => p.temperature === temp && !['Converti','Perdu'].includes(p.statut)).length
          const cfg = TEMP_CONFIG[temp]
          return (
            <div key={temp} className="card" style={{ borderLeft: `3px solid ${cfg.color}`, cursor: 'pointer' }}
              onClick={() => setFiltre(temp)}>
              <div className="stat-label">{cfg.emoji} {temp}</div>
              <div className="stat-value" style={{ color: cfg.color }}>{count}</div>
            </div>
          )
        })}
        <div className="card" style={{ borderLeft: '3px solid var(--success)' }}>
          <div className="stat-label">✅ Convertis</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            {prospects.filter(p => p.statut === 'Converti').length}
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
        {filtres.map(f => (
          <button key={f} onClick={() => setFiltre(f)} style={{
            padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600,
            cursor: 'pointer', border: 'none', fontFamily: 'DM Sans',
            background: filtre === f ? 'var(--accent)' : 'var(--surface)',
            color: filtre === f ? '#fff' : 'var(--muted)',
            border: filtre === f ? 'none' : '1.5px solid var(--border)',
          }}>
            {f === 'Chaud' ? '🔥 ' : f === 'Tiède' ? '🌡️ ' : f === 'Froid' ? '🧊 ' : ''}{f}
          </button>
        ))}
      </div>

      {/* Tableau prospects */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Prospect</th>
              <th>Temp.</th>
              <th>Statut</th>
              <th>Contact</th>
              <th>Date relance</th>
              <th>Suivi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="loading">Chargement…</td></tr>
            ) : prospectsFiltres.map(p => {
              const tempCfg   = TEMP_CONFIG[p.temperature]   ?? TEMP_CONFIG.Froid
              const statutCfg = STATUT_CONFIG[p.statut]      ?? STATUT_CONFIG['À contacter']
              const relance   = formatDate(p.date_relance)
              const nbEntrees = (p.historique ?? []).length
              return (
                <tr key={p.id} style={{ cursor: 'pointer' }} onClick={() => setSelected(p)}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{p.nom}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{p.type_etablissement}</div>
                  </td>
                  <td>
                    <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, background: tempCfg.bg, color: tempCfg.color }}>
                      {tempCfg.emoji} {p.temperature}
                    </span>
                  </td>
                  <td>
                    <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, background: statutCfg.bg, color: statutCfg.color }}>
                      {p.statut}
                    </span>
                  </td>
                  <td style={{ fontSize: 12 }}>
                    <div>{p.contact_nom || '—'}</div>
                    <div style={{ color: 'var(--muted)' }}>{p.contact_tel || ''}</div>
                  </td>
                  <td>
                    {typeof relance === 'object' ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: relance.color }}>
                          {relance.text}<br/>
                          <span style={{ fontSize: 10, fontWeight: 400 }}>{relance.suffix}</span>
                        </span>
                        <button
                          onClick={e => { e.stopPropagation(); openCalendar({
                            title: `📞 Relance — ${p.nom}`,
                            date: p.date_relance,
                            description: `Prospect ${p.temperature} — ${p.statut}\nContact : ${p.contact_nom || '—'} ${p.contact_tel || ''}\nNotes : ${p.notes || ''}`,
                            duration: 30,
                          })}}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, padding: 2 }}
                          title="Ajouter dans Google Calendar"
                        >📅</button>
                      </div>
                    ) : <span style={{ color: 'var(--muted)', fontSize: 12 }}>—</span>}
                  </td>
                  <td>
                    <span style={{ fontSize: 11, color: nbEntrees > 0 ? 'var(--accent)' : 'var(--muted)', fontWeight: 600 }}>
                      {nbEntrees > 0 ? `📋 ${nbEntrees} entrée${nbEntrees > 1 ? 's' : ''}` : 'Aucun suivi'}
                    </span>
                  </td>
                </tr>
              )
            })}
            {!loading && prospectsFiltres.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 24 }}>
                Aucun prospect dans cette catégorie
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modale création */}
      {showCreate && (
        <Modal title="➕ Nouveau prospect" onClose={() => setShowCreate(false)}>
          <form onSubmit={handleCreate}>
            {/* Recherche SIRET */}
            <div className="form-group">
              <label className="form-label">🔍 Recherche par SIRET (optionnel)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="form-input"
                  placeholder="14 chiffres — ex: 12345678901234"
                  value={form.siret}
                  onChange={e => { set('siret', e.target.value); setSiretError('') }}
                  style={{ flex: 1 }}
                  maxLength={14}
                />
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => lookupSiret(form.siret)}
                  disabled={siretLoading}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  {siretLoading ? '⏳' : '🔍 Chercher'}
                </button>
              </div>
              {siretError && <div style={{ fontSize: 11, color: 'var(--warn)', marginTop: 4 }}>⚠️ {siretError}</div>}
              {form.nom && form.siret && !siretError && (
                <div style={{ fontSize: 11, color: 'var(--success)', marginTop: 4 }}>✅ Établissement trouvé — champs pré-remplis</div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Nom de l'établissement</label>
              <input className="form-input" placeholder="École des Arts de Cergy"
                value={form.nom} onChange={e => set('nom', e.target.value)} required />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Température</label>
                <select className="form-select" value={form.temperature} onChange={e => set('temperature', e.target.value)}>
                  {['Chaud','Tiède','Froid'].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Statut</label>
                <select className="form-select" value={form.statut} onChange={e => set('statut', e.target.value)}>
                  {['À contacter','Contacté','En discussion'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Contact</label>
                <input className="form-input" placeholder="Mme Martin" value={form.contact_nom} onChange={e => set('contact_nom', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Téléphone</label>
                <input className="form-input" placeholder="06 XX XX XX XX" value={form.contact_tel} onChange={e => set('contact_tel', e.target.value)} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" placeholder="contact@ecole.fr"
                value={form.email} onChange={e => set('email', e.target.value)} />
            </div>

            <div className="form-group">
              <label className="form-label">Date de relance</label>
              <input className="form-input" type="date" value={form.date_relance} onChange={e => set('date_relance', e.target.value)} />
            </div>

            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-input" placeholder="Contexte, besoins…" value={form.notes}
                onChange={e => set('notes', e.target.value)} style={{ height: 60, resize: 'none' }} />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={saving}>
              {saving ? 'Enregistrement…' : '✅ Créer le prospect'}
            </button>
          </form>
        </Modal>
      )}

      {/* Modale fiche prospect */}
      {selected && (
        <ProspectModal
          prospect={selected}
          onClose={() => setSelected(null)}
          onSave={async (id, payload) => { await updateProspect(id, payload); setSelected(null) }}
          onAddHistorique={addHistorique}
        />
      )}
    </div>
  )
}
