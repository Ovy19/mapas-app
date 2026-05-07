import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

const ACCENT = [0, 82, 204]       // #0052cc
const TEXT   = [26, 29, 46]       // #1a1d2e
const MUTED  = [122, 127, 154]    // #7a7f9a
const LIGHT  = [232, 240, 255]    // --accent-light

export function generateInvoicePDF(facture) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()

  // ── Header band ──────────────────────────────────────────
  doc.setFillColor(...ACCENT)
  doc.rect(0, 0, W, 38, 'F')

  // Brand name
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(28)
  doc.setTextColor(255, 255, 255)
  doc.text('ASHUNTER', 14, 22)

  // Tagline under brand
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(192, 212, 255)
  doc.text('MON OUTIL PRO — MAPAS', 14, 30)

  // Facture label (top right)
  doc.setFontSize(11)
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.text('FACTURE', W - 14, 18, { align: 'right' })
  doc.setFontSize(16)
  doc.text(facture.numero, W - 14, 28, { align: 'right' })

  // ── Émetteur & Client blocks ──────────────────────────────
  const blockY = 48

  // Émetteur (left)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...MUTED)
  doc.text('DE', 14, blockY)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...TEXT)
  doc.text('ASHUNTER', 14, blockY + 7)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  const emetteurLines = [
    'Micro-entrepreneur — Code APE 8559A',
    'SIRET : 909 286 163 00029',
    '17 Avenue de l\'Europe, 77600 Bussy-Saint-Georges',
    'amoussou.steven@gmail.com',
  ]
  emetteurLines.forEach((line, i) => doc.text(line, 14, blockY + 13 + i * 5))

  // Client (right)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...MUTED)
  doc.text('POUR', W / 2 + 10, blockY)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...TEXT)
  doc.text(facture.client_nom || '—', W / 2 + 10, blockY + 7)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  const adresseLines = (facture.adresse_client || '').split('\n').filter(Boolean)
  adresseLines.forEach((line, i) => doc.text(line, W / 2 + 10, blockY + 13 + i * 5))

  // Date & échéance
  const dateY = blockY + 36
  doc.setDrawColor(...ACCENT)
  doc.setFillColor(...LIGHT)
  doc.roundedRect(W / 2 + 10, dateY - 5, W / 2 - 24, 18, 3, 3, 'FD')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...ACCENT)
  doc.text('DATE', W / 2 + 14, dateY + 1)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...TEXT)
  doc.text(formatDate(facture.date_facturation), W / 2 + 14, dateY + 7)

  // ── Separator line ────────────────────────────────────────
  const tableY = blockY + 60
  doc.setDrawColor(...ACCENT)
  doc.setLineWidth(0.5)
  doc.line(14, tableY - 8, W - 14, tableY - 8)

  // ── Prestations table ─────────────────────────────────────
  const lignes = Array.isArray(facture.lignes) && facture.lignes.length > 0
    ? facture.lignes
    : [{ site: facture.objet || 'Formation', heures: facture.heures, taux: facture.taux }]

  const tableBody = lignes.map(l => {
    const montant = (parseFloat(l.heures) || 0) * (parseFloat(l.taux) || 0)
    return [
      l.site || facture.objet || 'Formation',
      l.heures ? `${l.heures} h` : '—',
      l.taux   ? `${l.taux} €/h` : '—',
      `${montant.toFixed(2)} €`,
    ]
  })

  autoTable(doc, {
    startY: tableY,
    head: [['Site / Prestation', 'Heures', 'Taux horaire', 'Montant HT']],
    body: tableBody,
    styles: { font: 'helvetica', fontSize: 10, cellPadding: 5, textColor: TEXT },
    headStyles: { fillColor: ACCENT, textColor: [255,255,255], fontStyle: 'bold', fontSize: 9 },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { cellWidth: 25, halign: 'center' },
      2: { cellWidth: 35, halign: 'center' },
      3: { cellWidth: 35, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  })

  // ── Total HT (visible par le client) ─────────────────────
  const finalY = doc.lastAutoTable.finalY + 10
  const recapX = W - 14 - 90
  const recapW = 90

  doc.setFillColor(248, 249, 252)
  doc.setDrawColor(...ACCENT)
  doc.roundedRect(recapX, finalY, recapW, 28, 4, 4, 'FD')

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  doc.text('Montant HT', recapX + 6, finalY + 10)
  doc.text('TVA', recapX + 6, finalY + 19)

  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...TEXT)
  doc.text(`${(facture.montant_ht || 0).toFixed(2)} €`, recapX + recapW - 6, finalY + 10, { align: 'right' })
  doc.setTextColor(...MUTED)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text('Non applicable — Art. 293B CGI', recapX + recapW - 6, finalY + 19, { align: 'right' })

  // Total à payer
  const totalY = finalY + 34
  doc.setFillColor(...ACCENT)
  doc.roundedRect(recapX, totalY, recapW, 16, 4, 4, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(255, 255, 255)
  doc.text('TOTAL À PAYER', recapX + 6, totalY + 10)
  doc.setFontSize(12)
  doc.text(`${(facture.montant_ht || 0).toFixed(2)} €`, recapX + recapW - 6, totalY + 10, { align: 'right' })

  // ── Footer ────────────────────────────────────────────────
  const footerY = doc.internal.pageSize.getHeight() - 20
  doc.setFillColor(248, 249, 252)
  doc.rect(0, footerY - 6, W, 34, 'F')

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(...MUTED)
  doc.text(
    'TVA non applicable — Art. 293B du CGI  |  Micro-entrepreneur  |  Paiement sous 30 jours',
    W / 2, footerY + 1, { align: 'center' }
  )
  doc.setFontSize(7)
  doc.text(
    'IBAN : FR76 4061 8804 4000 0406 9839 938  |  BIC : BOUS FRPP XXX  |  BoursoBank',
    W / 2, footerY + 7, { align: 'center' }
  )
  doc.text(
    `${facture.numero} — Généré via MAPAS ASHUNTER le ${new Date().toLocaleDateString('fr-FR')}`,
    W / 2, footerY + 13, { align: 'center' }
  )

  doc.save(`ASHUNTER-${facture.numero}.pdf`)
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
}
