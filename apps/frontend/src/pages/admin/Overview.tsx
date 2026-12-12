import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import Stat from '../../components/ui/Stat'
import { getStoreApplications, getStoreUsers, getStoreCampaigns, subscribeToStore } from '../../services/store'
import { WEEKS } from '../../services/mock'

export default function AdminOverview() {
  const [users, setUsers] = useState<any[]>([])
  const [apps, setApps] = useState<any[]>([])
  const [campaigns, setCampaigns] = useState<any[]>([])

  useEffect(() => {
    const refresh = () => {
      setUsers(getStoreUsers())
      setApps(getStoreApplications())
      setCampaigns(getStoreCampaigns())
    }
    refresh()
    const unsub = subscribeToStore(refresh)
    return () => unsub()
  }, [])

  const activeCampaign = campaigns.find((c) => c.statut === 'OUVERTE') || campaigns[0]
  const max = 80

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-navy">
            Supervision & Administration Générale
          </h1>
          <p className="text-xs text-muted mt-1">
            Pilotage technique, gestion des accès et suivi des flux d’admissions IIT & ISB.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/administration/campagnes" className="btn-outline text-xs py-2 px-3 font-semibold">
            {activeCampaign?.nom || 'Campagne 2027-2028'} ▾
          </Link>
        </div>
      </div>

      {/* KPI Globales */}
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
        <Stat label="Établissements gérés" value={2} hint="IIT & ISB (Sfax)" />
        <Stat label="Formations au catalogue" value={6} hint="Programmes accrédités" />
        <Stat label="Comptes utilisateurs" value={users.length} hint="Candidats & Équipes habilitées" />
        <Stat label="Candidatures actives" value={apps.length} hint="Campagne en cours d'examen" />
      </div>

      {/* Graphique des Dépôts & Campagne active */}
      <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <section className="card p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-navy">Dynamique des candidatures reçues</h2>
            <p className="text-xs text-muted">Flux hebdomadaires sur la campagne en cours · IIT & ISB</p>
          </div>

          <div className="flex h-44 items-end gap-4 pt-4" role="img" aria-label="Nouveaux dossiers par semaine">
            {WEEKS.map(([w, n], i) => (
              <div key={w} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] font-bold text-navy">{n}</span>
                <div
                  className={`w-full rounded-sm transition-all ${
                    i === WEEKS.length - 1 ? 'bg-navy' : 'bg-navy/40 hover:bg-navy/60'
                  }`}
                  style={{ height: `${(n / max) * 100}%` }}
                />
                <span className="text-[10px] text-muted">{w}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card bg-navy-light/60 p-5 flex flex-col justify-between border border-navy/15">
          <div>
            <Badge tone="green">Campagne Principale Active</Badge>
            <h2 className="mt-3 text-lg font-bold text-navy">{activeCampaign?.nom}</h2>
            <p className="text-xs text-muted">{activeCampaign?.anneeUniversitaire} · IIT & ISB</p>

            <div className="mt-4 border-t border-line/60 pt-3 text-xs text-muted space-y-1">
              <p>• Période : du {activeCampaign?.dateOuverture} au {activeCampaign?.dateCloture}</p>
              <p>• Périmètre : Licences, Masters & Cycles Ingénieurs</p>
              <p>• Statut technique : Inscriptions ouvertes 100% dématérialisées</p>
            </div>
          </div>

          <div className="mt-6">
            <Link
              to="/administration/campagnes"
              className="btn-primary w-full text-center text-xs py-2 font-bold"
            >
              Paramétrer les campagnes →
            </Link>
          </div>
        </section>
      </div>

      {/* Rôles et Comptes Répertoire */}
      <section className="card p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div>
            <h2 className="text-base font-bold text-navy">Comptes utilisateurs & Rôles habilités (SA-5)</h2>
            <p className="text-xs text-muted">Contrôle des accès selon la matrice de responsabilités</p>
          </div>
          <Link
            to="/administration/utilisateurs"
            className="btn-outline text-xs py-1.5 px-3 font-semibold text-navy"
          >
            Gérer tous les comptes →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] uppercase text-muted border-b border-line bg-canvas/40">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Utilisateur</th>
                <th className="py-2.5 px-3 font-semibold">Rôle système</th>
                <th className="py-2.5 px-3 font-semibold">Périmètre</th>
                <th className="py-2.5 px-3 font-semibold">Droits d'accès</th>
                <th className="py-2.5 px-3 text-right font-semibold">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.slice(0, 5).map((u) => (
                <tr key={u.id} className="hover:bg-canvas/50 transition-colors">
                  <td className="py-3 px-3">
                    <p className="font-bold text-navy">{u.prenom} {u.nom}</p>
                    <p className="text-[10px] text-muted">{u.email}</p>
                  </td>
                  <td className="px-3">
                    <Badge tone="blue">{u.role}</Badge>
                  </td>
                  <td className="px-3 font-medium text-ink">
                    {u.institution === 'TOUTES' ? 'IIT & ISB (Global)' : u.institution || 'Dossier personnel'}
                  </td>
                  <td className="px-3 text-muted text-[11px]">
                    {u.role === 'ADMINISTRATEUR'
                      ? 'Administration technique & gestion des comptes'
                      : u.role === 'DIRECTION'
                      ? 'Consultation globale & statistiques'
                      : u.role === 'RESPONSABLE_ENTRETIEN'
                      ? 'Dossiers affectés, entretiens & décisions'
                      : u.role === 'RESPONSABLE_ACADEMIQUE'
                      ? 'Étude des dossiers & validation admissions'
                      : 'Espace candidat individuel'}
                  </td>
                  <td className="px-3 text-right">
                    <Badge tone={u.actif ? 'green' : 'gray'}>
                      {u.actif ? 'Actif' : 'Désactivé'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
