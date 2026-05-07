import { useState } from 'react'
import MailModal from '../components/MailModal'
import { useFactures } from '../hooks/useFactures'
import { useClients } from '../hooks/useClients'

export const MAILS = [
  {
    id: 'facture',
    icon: '🧾',
    title: '🧾 Envoi de facture',
    desc: 'Accompagne le PDF généré par MAPAS',
    linkedType: 'facture',
    body: `Objet : Facture [numero] — [objet]\n\nMadame, Monsieur,\n\nVeuillez trouver ci-joint la facture [numero] d'un montant de [montant_ht] € relative à la formation "[objet]" dispensée le [date].\n\nRèglement à effectuer sous 30 jours par virement aux coordonnées indiquées sur la facture.\n\nPour toute question, je reste à votre disposition.\n\nCordialement,\nASHUNTER`,
  },
  {
    id: 'relance',
    icon: '⏰',
    title: '⏰ Relance impayé',
    desc: 'Relance courtoise après 30 jours sans paiement',
    linkedType: 'facture',
    body: `Objet : Relance amiable — Facture [numero] en attente\n\nMadame, Monsieur,\n\nSauf erreur de ma part, la facture [numero] de [montant_ht] € émise le [date] n'a pas encore été réglée à ce jour.\n\nJe me permets de vous relancer et vous serais reconnaissant de procéder au règlement dans les meilleurs délais.\n\nSi le paiement a déjà été effectué, merci de ne pas tenir compte de ce message.\n\nCordialement,\nASHUNTER`,
  },
  {
    id: 'confirmation',
    icon: '✅',
    title: '✅ Confirmation de formation',
    desc: 'Après accord — envoyer les détails pratiques',
    linkedType: 'facture',
    body: `Objet : Confirmation — [objet] du [date]\n\nMadame, Monsieur,\n\nJe confirme la formation "[objet]" dans les conditions suivantes :\n\n✅ Informations pratiques :\n• Date : [date]\n• Horaires : [horaires]\n• Lieu : [adresse_client]\n• Nombre de participants : [X]\n\nUne convention de formation vous sera transmise sous 48h pour signature.\n\nCordialement,\nASHUNTER`,
  },
  {
    id: 'devis',
    icon: '📋',
    title: '📋 Envoi de devis',
    desc: 'Proposer une formation à une école ou un organisme',
    linkedType: 'client',
    body: `Objet : Proposition de formation — [Nom de la formation]\n\nMadame, Monsieur,\n\nJe me permets de vous adresser une proposition de formation destinée à [client_nom].\n\n📋 Détails de la proposition :\n• Durée : [X] heures\n• Format : [présentiel / distanciel]\n• Tarif : [X] €\n• Dates proposées : [dates]\n\nJe reste disponible pour adapter le programme à vos besoins.\n\nCordialement,\nASHUNTER`,
  },
  {
    id: 'demarchage',
    icon: '🤝',
    title: '🤝 Démarchage nouvelle école',
    desc: 'Premier contact pour proposer tes services',
    linkedType: 'client',
    body: `Objet : Proposition de partenariat — Formateur expert en [domaine]\n\nMadame, Monsieur,\n\nFormateur indépendant spécialisé en [domaine], j'interviens auprès de plusieurs établissements d'enseignement.\n\nMes domaines d'expertise : [liste]\n\nJe serais ravi d'échanger sur vos besoins en formation pour la prochaine année scolaire.\n\nSeriez-vous disponible pour un échange de 20 minutes ?\n\nCordialement,\nASHUNTER`,
  },
  {
    id: 'opco',
    icon: '🏢',
    title: '🏢 Contact partenaire OPCO',
    desc: 'Pitcher un partenariat via ta SASU',
    linkedType: null,
    body: `Objet : Proposition de partenariat — Formations entreprises finançables OPCO\n\nMadame, Monsieur,\n\nJe dirige ASHUNTER, organisme de formation spécialisé en [domaine]. Nous cherchons à établir un partenariat avec un expert de la gestion des prises en charge OPCO.\n\nNotre proposition :\n• Nous apportons les clients entreprises et les formations\n• Vous gérez les dossiers de prise en charge OPCO\n• Collaboration sur la base d'une rémunération partagée\n\nJe serais disponible pour un échange à votre convenance.\n\nCordialement,\nASHUNTER — [email] — [téléphone]`,
  },
]

export default function Mails() {
  const [selected, setSelected] = useState(null)
  const { factures } = useFactures()
  const { clients }  = useClients()

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Modèles de mails</div>
          <div className="page-sub">Lie un document pour pré-remplir automatiquement le mail</div>
        </div>
      </div>

      {MAILS.map(mail => (
        <div key={mail.id} className="mail-row" onClick={() => setSelected(mail)}>
          <div className="mail-icon">{mail.icon}</div>
          <div>
            <div className="mail-name">{mail.title.replace(/^.+ /, '')}</div>
            <div className="mail-desc">{mail.desc}</div>
          </div>
          {mail.linkedType && (
            <span style={{
              fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, marginRight: 8,
              background: mail.linkedType === 'facture' ? 'var(--accent-light)' : 'var(--success-light)',
              color: mail.linkedType === 'facture' ? 'var(--accent)' : 'var(--success)',
            }}>
              {mail.linkedType === 'facture' ? '🧾 facture' : '👥 client'}
            </span>
          )}
          <span style={{ marginLeft: 'auto', color: 'var(--accent)', fontWeight: 700 }}>Ouvrir →</span>
        </div>
      ))}

      {selected && (
        <MailModal
          mail={selected}
          factures={factures}
          clients={clients}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
