import { Link } from 'react-router-dom'
import Stat from '../../components/ui/Stat'
import { useToast } from '../../components/ui/Toast'
import { IconChart, IconDownload } from '../../components/ui/Icons'

const AUDIT_LOGS = [
  { id: 'log-1', date: '2026-11-14 16:40', action: 'Décision d’admission enregistrée', user: 'Sarra Mansour (Admissions)', ip: '197.1.84.12', detail: 'Dossier SC-2027-0093 passé au statut ACCEPTEE' },
  { id: 'log-2', date: '2026-11-14 15:15', action: 'Créneau entretien validé', user: 'Dr. Ahmed Fakhfakh (IIT)', ip: '197.1.84.10', detail: 'Entretien int-001 confirmé pour Salma Jaziri' },
  { id: 'log-3', date: '2026-11-14 14:02', action: 'Modification rôle utilisateur', user: 'Karim Trabelsi (Admin)', ip: '41.226.11.45', detail: 'Mise à jour permissions pour sarra.mansour@smartcampus.tn' },
  { id: 'log-4', date: '2026-11-14 11:20', action: 'Dépôt dossier candidat', user: 'Amira Ben Ali (Candidat)', ip: '102.156.40.8', detail: 'Consentement RGPD validé (POST /applications/SC-2027-0142/consent)' },
  { id: 'log-5', date: '2026-11-14 09:05', action: 'Synchronisation tarifs SA-21', user: 'Karim Trabelsi (Admin)', ip: '41.226.11.45', detail: 'Grille tarifaire Cycle ingénieur IIT mise à jour' }
]

export default function AdminReports() {
  const { showToast } = useToast()

  const handleExport = () => {
    showToast('Export du journal d’audit (Format CSV sécurisé) téléchargé.', 'success')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
            <Link to="/administration" className="hover:underline">Administration</Link> / Journal & Rapports globaux
          </nav>
          <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy flex items-center gap-2">
            <IconChart size={28} className="text-navy" />
            <span>Journal d’Audit & Métriques Système</span>
          </h1>
          <p className="mt-1 text-xs text-muted">
            Traçabilité des opérations, sécurité des données et supervision globale de la plateforme SmartCampus AI.
          </p>
        </div>

        <button
          onClick={handleExport}
          className="btn-outline text-xs py-2 px-3 flex items-center gap-1.5 font-semibold"
        >
          <IconDownload size={14} />
          Télécharger l'audit (CSV)
        </button>
      </div>

      {/* KPI Système */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Disponibilité (Uptime)" value="99.98 %" hint="Serveurs actifs NAU Cloud" />
        <Stat label="Temps de réponse moyen" value="42 ms" hint="Passerelle API / Mock store" />
        <Stat label="Volume des pièces stockées" value="1.8 Go" hint="Chiffrement au repos actif" />
        <Stat label="Incidents signalés" value="0" hint="Système 100% nominal" />
      </div>

      {/* Tableau Journal d'Audit */}
      <section className="card p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <h2 className="text-sm font-bold text-navy uppercase tracking-wider">
            Journal des actions récentes (Audit Trail)
          </h2>
          <span className="pill text-[10px] bg-emerald-50 text-emerald-700 font-bold">
            Horodatage Certifié
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] uppercase text-muted border-b border-line bg-canvas/40">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Date & Heure</th>
                <th className="py-2.5 px-3 font-semibold">Action effectuée</th>
                <th className="py-2.5 px-3 font-semibold">Utilisateur responsable</th>
                <th className="py-2.5 px-3 font-semibold">Adresse IP</th>
                <th className="py-2.5 px-3 font-semibold">Détails opération</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {AUDIT_LOGS.map((log) => (
                <tr key={log.id} className="hover:bg-canvas/50 transition-colors">
                  <td className="py-3 px-3 text-muted font-mono text-[11px] whitespace-nowrap">
                    {log.date}
                  </td>
                  <td className="px-3">
                    <p className="font-bold text-navy">{log.action}</p>
                  </td>
                  <td className="px-3 font-medium text-ink">{log.user}</td>
                  <td className="px-3 font-mono text-[11px] text-muted">{log.ip}</td>
                  <td className="px-3 text-muted text-[11px]">{log.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
