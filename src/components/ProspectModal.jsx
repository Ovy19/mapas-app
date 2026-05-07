import { useState } from 'react'
import Modal from './Modal'
import { openCalendar } from '../lib/calendar'

async function fetchSiret(siret) {
  const res  = await fetch(`https://recherche-entreprises.api.gouv.fr/search?q=${siret}&per_page=1`)
  const json = await res.json()
  return json.results?.[0] ?? null
}

const TYPES = ['École primaire','Collège','Lycée','BTS / Université','Centre de formation','Entreprise','Organisme','Autre']
const STATUTS = ['À contacter','Contacté','En discussion','Converti','Perdu']
const TEMPERATURES = ['Chaud','Tiède','Froid']

const TEMP_CONFIG = {
  Chaud:  { emoji: '🔥', color: '#e05c00', bg: '#fff3ec' },
  Tiède:  { emoji: '🌡️', color: '#b07800', bg: '#fffbe6' },
  Froid:  { emoji: '🧊', color: '#0052cc', bg: '#e8f0ff' },
}

const STATUT_CONFIG = {
  'À contacter':  { color: 'var(--muted)',    bg: 'var(--surface2)' },
  'Contacté':     { color: 'var(--accent)',   bg: 'var(--accent-light)' },
  'En discussion':{ color: '#b07800',         bg: '#fffbe6' },
  'Converti':     { color: 'var(--success)',  bg: 'var(--success-light)' },
  'Perdu':        { color: 'var(--warn)',     bg: 'var(--warn-light)' },
}

const TYPE_HISTORIQUE = {
  note:      { emoji: '📝', label: 'Note' },
  appel:     { emoji: '📞', label: 'Appel' },
  email:     { emoji: '📧', label: 'Email' },
  rdv:       { emoji: '📅', label: 'RDV' },
  relance:   { emoji: '⏰', label: 'Relance' },
}

function formatDate(str) {
  if (!str) return '—'
  return new Date(str).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatDatetime(str) {
  if (!str) return '—'
  return new Date(str).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function ProspectModal({ prospect, onClose, onSave, onAddHistorique }) {
  const [form, setForm] = useState({
    nom:                prospect.nom                ?? '',
    contact_nom:        prospect.contact_nom        ?? '',
    contact_tel:        prospect.contact_tel        ?? '',
    email:              prospect.email              ?? '',
    siret:              prospect.siret              ?? '',
    type_etablissement: prospect.type_etablissement ?? 'École',
    temperature:        prospect.temperature        ?? 'Froid',
    statut:             prospect.statut             ?? 'À contacter',
    date_premier_contact: prospect.date_premier_contact ?? '',
    date_relance:       prospect.date_relance       ?? '',
    notes:              prospect.notes              ?? '',
  })
  const [siretLoading, setSiretLoading] = useState(false)
  const [siretError, setSiretError]     = useState('')

  async function lookupSiret() {
    const clean = form.siret.replace(/\s/g, '')
    if (clean.length !== 14) { setSiretError('14 chiffres requis'); return }
    setSiretLoading(true)
    setSiretError('')
    try {
      const r = await fetchSiret(clean)
      if (!r) { setSiretError('Aucun résultat'); return }
      const siege   = r.siege ?? {}
      const adresse = [siege.adresse, siege.code_postal, siege.commune].filter(Boolean).join(', ')
      setForm(prev => ({ ...prev, nom: r.nom_complet ?? prev.nom, adresse: adresse || prev.adresse }))
    } catch { setSiretError('Erreur réseau') }
    finally  { setSiretLoading(false) }
  }
  const [newNote, setNewNote]     = useState('')
  const [noteType, setNoteType]   = useState('note')
  const [saving, setSaving]       = useState(false)
  const [addingNote, setAddingNote] = useState(false)
  const [tab, setTab]             = useState('info')

  function set(k, v) { setForm(prev => ({ ...prev, [k]: v })) }

  async function handleSave() {
    setSaving(true)
    await onSave(prospect.id, form)
    setSaving(false)
    onClose()
  }

  async function handleAddNote() {
    if (!newNote.trim()) return
    setAddingNote(true)
    await onAddHistorique(prospect.id, newNote.trim(), noteType)
    // Si c'est un RDV, proposer de l'ajouter au calendrier
    if (noteType === 'rdv') {
      const today = new Date().toISOString().slice(0, 10)
      openCalendar({
        title: `📅 RDV — ${prospect.nom}`,
        date: today,
        description: newNote.trim(),
        duration: 60,
      })
    }
    setNewNote('')
    setAddingNote(false)
  }

  const tempCfg   = TEMP_CONFIG[form.temperature]
  const statutCfg = STATUT_CONFIG[form.statut]
  const historique = prospect.historique ?? []

  return (
    <Modal
      title={prospect.nom}
      onClose={onClose}
      footer={[
        <button key="save" className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Enregistrement…' : '💾 Sauvegarder'}
        </button>,
        <button key="close" className="btn btn-ghost" onClick={onClose}>Fermer</button>,
      ]}
    >
      {/* Badges température + statut */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700, background: tempCfg.bg, color: tempCfg.color }}>
          {tempCfg.emoji} {form.temperature}
        </span>
        <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700, background: statutCfg.bg, color: statutCfg.color }}>
          {form.statut}
        </span>
        {form.date_relance && (
          <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700, background: 'var(--surface2)', color: 'var(--muted)', marginLeft: 'auto' }}>
            📅 Relance : {formatDate(form.date_relance)}
          </span>
        )}
      </div>

      {/* Onglets */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
        {['info', 'suivi'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            flex: 1, padding: '8px', borderRadius: 9, fontSize: 12, fontWeight: 600,
            cursor: 'pointer', border: 'none', fontFamily: 'DM Sans',
            background: tab === t ? 'var(--accent)' : 'var(--surface2)',
            color: tab === t ? '#fff' : 'var(--muted)',
          }}>
            {t === 'info' ? '👤 Informations' : `📋 Suivi (${historique.length})`}
          </button>
        ))}
      </div>

      {/* Onglet Infos */}
      {tab === 'info' && (
        <>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Température</label>
              <select className="form-select" value={form.temperature} onChange={e => set('temperature', e.target.value)}>
                {TEMPERATURES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Statut</label>
              <select className="form-select" value={form.statut} onChange={e => set('statut', e.target.value)}>
                {STATUTS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          {/* Recherche SIRET */}
          <div className="form-group">
            <label className="form-label">🔍 SIRET</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="form-input" placeholder="14 chiffres"
                value={form.siret} maxLength={14}
                onChange={e => { set('siret', e.target.value); setSiretError('') }}
                style={{ flex: 1 }}
              />
              <button type="button" className="btn btn-ghost" onClick={lookupSiret}
                disabled={siretLoading} style={{ whiteSpace: 'nowrap' }}>
                {siretLoading ? '⏳' : '🔍 Remplir'}
              </button>
            </div>
            {siretError && <div style={{ fontSize: 11, color: 'var(--warn)', marginTop: 4 }}>⚠️ {siretError}</div>}
            {siretLoading === false && form.nom && !siretError && form.siret?.length === 14 && (
              <div style={{ fontSize: 11, color: 'var(--success)', marginTop: 4 }}>✅ Champs mis à jour</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Nom de l'établissement</label>
            <input className="form-input" value={form.nom} onChange={e => set('nom', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Type d'établissement</label>
            <select className="form-select" value={form.type_etablissement} onChange={e => set('type_etablissement', e.target.value)}>
              {TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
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
            <input className="form-input" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" type="email" placeholder="contact@ecole.fr"
              value={form.email} onChange={e => set('email', e.target.value)} />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">1er contact</label>
              <input className="form-input" type="date" value={form.date_premier_contact} onChange={e => set('date_premier_contact', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Date de relance</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="form-input" type="date" value={form.date_relance} onChange={e => set('date_relance', e.target.value)} style={{ flex: 1 }} />
                {form.date_relance && (
                  <button type="button" className="btn btn-ghost" style={{ whiteSpace: 'nowrap', padding: '0 10px' }}
                    title="Ajouter dans Google Calendar"
                    onClick={() => openCalendar({
                      title: `📞 Relance — ${prospect.nom}`,
                      date: form.date_relance,
                      description: `Prospect ${form.temperature} — ${form.statut}\nContact : ${form.contact_nom || '—'} ${form.contact_tel || ''}\nNotes : ${form.notes || ''}`,
                      duration: 30,
                    })}>📅</button>
                )}
              </div>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-input" placeholder="Contexte, besoins, remarques…"
              value={form.notes} onChange={e => set('notes', e.target.value)}
              style={{ height: 72, resize: 'none', lineHeight: 1.6 }} />
          </div>
        </>
      )}

      {/* Onglet Suivi / historique */}
      {tab === 'suivi' && (
        <>
          {/* Ajouter une entrée */}
          <div style={{ background: 'var(--surface2)', borderRadius: 10, padding: 14, marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
              {Object.entries(TYPE_HISTORIQUE).map(([key, { emoji, label }]) => (
                <button key={key} onClick={() => setNoteType(key)} style={{
                  padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                  cursor: 'pointer', border: 'none', fontFamily: 'DM Sans',
                  background: noteType === key ? 'var(--accent)' : 'var(--border)',
                  color: noteType === key ? '#fff' : 'var(--muted)',
                }}>
                  {emoji} {label}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="form-input"
                placeholder={`Ajouter une entrée ${TYPE_HISTORIQUE[noteType].label.toLowerCase()}…`}
                value={newNote}
                onChange={e => setNewNote(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddNote()}
                style={{ flex: 1 }}
              />
              <button className="btn btn-primary" onClick={handleAddNote} disabled={addingNote || !newNote.trim()}
                style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}>
                + Ajouter
              </button>
            </div>
          </div>

          {/* Timeline */}
          {historique.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13, padding: '20px 0' }}>
              Aucune entrée — commence à suivre ce prospect !
            </div>
          ) : (
            <div style={{ position: 'relative' }}>
              {historique.map((entry, i) => {
                const cfg = TYPE_HISTORIQUE[entry.type] ?? TYPE_HISTORIQUE.note
                return (
                  <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 14, position: 'relative' }}>
                    {/* Ligne verticale */}
                    {i < historique.length - 1 && (
                      <div style={{ position: 'absolute', left: 15, top: 30, bottom: -14, width: 2, background: 'var(--border)' }} />
                    )}
                    {/* Icône */}
                    <div style={{
                      width: 30, height: 30, borderRadius: '50%', background: 'var(--accent-light)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 14, flexShrink: 0, border: '2px solid var(--border)', zIndex: 1,
                    }}>
                      {cfg.emoji}
                    </div>
                    {/* Contenu */}
                    <div style={{ flex: 1, background: 'var(--surface2)', borderRadius: 10, padding: '10px 12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 1 }}>
                          {cfg.label}
                        </span>
                        <span style={{ fontSize: 10, color: 'var(--muted)' }}>{formatDatetime(entry.date)}</span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.5 }}>{entry.note}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}
    </Modal>
  )
}
