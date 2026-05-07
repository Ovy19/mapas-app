import { useNavigate } from 'react-router-dom'
import StatCard from '../components/StatCard'
import { useFactures } from '../hooks/useFactures'
import { useUrssaf } from '../hooks/useUrssaf'
import { useDossiers } from '../hooks/useDossiers'

const MOIS = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc']

function fmt(n) { return n.toLocaleString('fr-FR') }

export default function Dashboard() {
  const navigate = useNavigate()
  const { factures, loading: fLoading, caMois, impayees } = useFactures()
  const { pending: urssafPending } = useUrssaf()
  const { dossiers } = useDossiers()

  const urssafDu = urssafPending ? (urssafPending.cotisations || 0) : 0
  const netEstime = caMois - urssafDu

  const incomplets = dossiers.filter(d => {
    const docs = d.documents ?? []
    return docs.some(doc => !doc.done)
  }).slice(0, 2)

  const moisCourant = MOIS[new Date().getMonth()] + ' ' + new Date().getFullYear()

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Bonjour 👋</div>
          <div className="page-sub">Vue d'ensemble de ton activité — {moisCourant}</div>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/facturation')}>
          + Nouvelle facture
        </button>
      </div>

      {urssafPending && (
        <div className="alert">
          ⚠️ Déclaration Urssaf {urssafPending.periode} en attente —{' '}
          <strong style={{ marginLeft: 6, cursor: 'pointer', textDecoration: 'underline' }}
            onClick={() => navigate('/urssaf')}>
            Voir maintenant →
          </strong>
        </div>
      )}

      <div className="grid-4">
        <StatCard
          label="CA ce mois"
          value={fmt(caMois)}
          unit="€"
          delta={fLoading ? '…' : `${factures.length} facture(s) ce mois`}
        />
        <StatCard
          label="Urssaf à payer"
          value={fmt(urssafDu)}
          unit="€"
          delta={urssafPending ? `⚠ ${urssafPending.periode} non déclaré` : '✓ À jour'}
          deltaClass={urssafPending ? 'warn' : 'up'}
          accentLeft={urssafPending ? 'var(--warn)' : undefined}
        />
        <StatCard
          label="Factures impayées"
          value={impayees.length}
          delta={impayees[0] ? `${impayees[0].client_nom} — ${fmt(impayees[0].montant_ht)} €` : '✓ Tout encaissé'}
          deltaClass={impayees.length > 0 ? 'warn' : 'up'}
        />
        <StatCard
          label="Reste net estimé"
          value={fmt(Math.max(0, netEstime))}
          unit="€"
          delta="Après Urssaf payé"
          deltaClass="up"
          accentLeft="var(--success)"
        />
      </div>

      {incomplets.length > 0 && (
        <>
          <span className="stitle">Dossiers incomplets</span>
          <div className="grid-3">
            {incomplets.map(d => {
              const docs  = d.documents ?? []
              const done  = docs.filter(x => x.done).length
              const total = docs.length
              const manquants = total - done
              return (
                <div key={d.id} className="card" style={{ cursor: 'pointer', borderLeft: '3px solid var(--warn)' }}
                  onClick={() => navigate('/dossiers')}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <span style={{ fontSize: 20 }}>{d.icon}</span>
                    <strong>{d.nom}</strong>
                    <span className="pill pill-orange" style={{ marginLeft: 'auto' }}>
                      {manquants} manquant{manquants > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="dossier-bar">
                    <div className="dossier-fill" style={{ width: `${total ? (done/total)*100 : 0}%` }} />
                  </div>
                </div>
              )
            })}
            <div className="card" style={{ cursor: 'pointer' }} onClick={() => navigate('/dossiers')}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 20 }}>📁</span>
                <span style={{ color: 'var(--accent)', fontWeight: 600 }}>Voir tous les dossiers →</span>
              </div>
            </div>
          </div>
        </>
      )}

      <span className="stitle">Dernières factures</span>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>N° Facture</th><th>Client</th><th>Montant</th><th>Date</th><th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {fLoading ? (
              <tr><td colSpan={5} className="loading">Chargement…</td></tr>
            ) : factures.slice(0, 5).map(f => (
              <tr key={f.id}>
                <td style={{ fontWeight: 600, color: 'var(--accent)' }}>{f.numero}</td>
                <td>{f.client_nom}</td>
                <td><strong>{fmt(f.montant_ht)} €</strong></td>
                <td>{f.date_facturation ? new Date(f.date_facturation).toLocaleDateString('fr-FR') : '—'}</td>
                <td><span className={`pill ${f.statut === 'Payée' ? 'pill-green' : 'pill-orange'}`}>{f.statut}</span></td>
              </tr>
            ))}
            {!fLoading && factures.length === 0 && (
              <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: 20 }}>
                Aucune facture — commence par en créer une !
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
