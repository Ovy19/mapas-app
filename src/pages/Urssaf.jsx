import { useUrssaf } from '../hooks/useUrssaf'
import StatCard from '../components/StatCard'

function fmt(n) { return (n || 0).toLocaleString('fr-FR') }

export default function Urssaf() {
  const { declarations, loading, pending, totalPaye } = useUrssaf()

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Urssaf</div>
          <div className="page-sub">Suivi de tes déclarations et cotisations</div>
        </div>
      </div>

      {pending && (
        <div className="alert">
          ⚠️ Déclaration {pending.periode} à faire dès maintenant — CA à déclarer :{' '}
          <strong style={{ marginLeft: 4 }}>{fmt(pending.ca_declare)} €</strong>
        </div>
      )}

      <div className="grid-3">
        <StatCard
          label={pending ? `CA à déclarer (${pending.periode})` : 'Dernière période'}
          value={fmt(pending?.ca_declare ?? 0)}
          unit="€"
          delta={pending ? `Période ${pending.periode}` : '✓ Tout déclaré'}
          deltaClass={pending ? 'warn' : 'up'}
          accentLeft={pending ? 'var(--warn)' : undefined}
        />
        <StatCard
          label={pending ? `Cotisations ${pending.periode} à payer` : 'Cotisations à jour'}
          value={fmt(pending?.cotisations ?? 0)}
          unit="€"
          delta="22,1% Urssaf + 0,2% CFP"
          deltaClass={pending ? 'warn' : 'up'}
          accentLeft={pending ? 'var(--warn)' : undefined}
        />
        <StatCard label="Taux appliqué" value="22,3" unit="%" delta="Prestation de services BIC" />
      </div>

      <span className="stitle">Historique des déclarations</span>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Période</th><th>CA déclaré</th><th>Urssaf payé</th>
              <th>Date de paiement</th><th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="loading">Chargement…</td></tr>
            ) : declarations.map(d => (
              <tr key={d.id}>
                <td><strong>{d.periode}</strong></td>
                <td>{fmt(d.ca_declare)} €</td>
                <td>{fmt(d.cotisations)} €</td>
                <td>{d.date_paiement ? new Date(d.date_paiement).toLocaleDateString('fr-FR') : '—'}</td>
                <td>
                  <span className={`pill ${d.statut === 'Payé' ? 'pill-green' : 'pill-orange'}`}>
                    {d.statut === 'Payé' ? 'Payé ✓' : d.statut}
                  </span>
                </td>
              </tr>
            ))}
            {!loading && declarations.length === 0 && (
              <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: 20 }}>
                Aucune déclaration — à ajouter via Supabase
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      <a href="https://www.autoentrepreneur.urssaf.fr" target="_blank" rel="noreferrer">
        <button className="btn btn-primary">🔗 Déclarer sur Urssaf.fr</button>
      </a>
    </div>
  )
}
