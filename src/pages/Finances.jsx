import { useFactures } from '../hooks/useFactures'
import { useUrssaf } from '../hooks/useUrssaf'
import StatCard from '../components/StatCard'

const MOIS_LABELS = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc']
const PLAFOND_MICRO = 77700

function fmt(n) { return (n || 0).toLocaleString('fr-FR') }

export default function Finances() {
  const { factures } = useFactures()
  const { totalPaye, pending } = useUrssaf()

  const currentYear = new Date().getFullYear()

  // CA par mois pour l'année courante
  const caParMois = Array.from({ length: 12 }, (_, i) => ({
    label: MOIS_LABELS[i],
    value: factures
      .filter(f => {
        const d = new Date(f.date_facturation)
        return d.getMonth() === i && d.getFullYear() === currentYear
      })
      .reduce((acc, f) => acc + (f.montant_ht || 0), 0),
  }))

  const caAnnuel = caParMois.reduce((acc, m) => acc + m.value, 0)
  const urssafEnAttente = pending ? (pending.cotisations || 0) : 0
  const netEncaisse = caAnnuel - totalPaye
  const pctPlafond = Math.round((caAnnuel / PLAFOND_MICRO) * 100)

  const maxBar = Math.max(...caParMois.map(m => m.value), 1)
  const moisActuel = new Date().getMonth()

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Vue Finances</div>
          <div className="page-sub">Micro-entreprise — {currentYear}</div>
        </div>
      </div>

      <div className="grid-4">
        <StatCard label="CA Annuel (YTD)" value={fmt(caAnnuel)} unit="€"
          delta={`Janvier → ${MOIS_LABELS[moisActuel]} ${currentYear}`} />
        <StatCard label="Urssaf payé" value={fmt(totalPaye)} unit="€"
          delta={urssafEnAttente ? `+ ${fmt(urssafEnAttente)} € en attente` : '✓ À jour'}
          deltaClass={urssafEnAttente ? 'warn' : 'up'}
          accentLeft={urssafEnAttente ? 'var(--warn)' : undefined} />
        <StatCard label="Net encaissé" value={fmt(netEncaisse)} unit="€"
          delta="Après charges payées" deltaClass="up"
          accentLeft="var(--success)" />
        <StatCard label={`Plafond micro (${fmt(PLAFOND_MICRO)} €)`} value={`${pctPlafond}`} unit="%"
          delta={`${fmt(caAnnuel)} € / ${fmt(PLAFOND_MICRO)} € — ${pctPlafond < 80 ? 'OK ✓' : '⚠ Attention'}`}
          deltaClass={pctPlafond < 80 ? 'up' : 'warn'} />
      </div>

      <span className="stitle">CA mensuel {currentYear}</span>
      <div className="card">
        <div className="bar-chart">
          {caParMois.map((m, i) => (
            <div key={i} className="bar-col">
              <div className="bar-wrap">
                <div
                  className="bar"
                  style={{
                    height: `${Math.max(4, (m.value / maxBar) * 100)}%`,
                    background: i === moisActuel
                      ? 'linear-gradient(to top, var(--accent), #4da6ff)'
                      : 'linear-gradient(to top, var(--accent), #80b0ff)',
                    opacity: m.value === 0 ? 0.3 : 1,
                  }}
                  title={`${m.label} : ${fmt(m.value)} €`}
                />
              </div>
              <div className="bar-label">
                {m.label}<br />
                <strong style={{ color: i === moisActuel ? 'var(--accent)' : undefined }}>
                  {m.value ? `${fmt(m.value)} €` : '—'}
                </strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
