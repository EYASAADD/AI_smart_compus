import { useMemo, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import Stat from '../../components/ui/Stat'
import { getStoreApplications, subscribeToStore } from '../../services/store'
import { getApplications } from '../../services/applications'
import type { Application, Tone } from '../../types'
import { useToast } from '../../components/ui/Toast'
import { IconSearch, IconDownload } from '../../components/ui/Icons'

const TABS = [
  { label: 'Toutes', status: '' },
  { label: 'À étudier', status: 'SOUMISE' },
  { label: 'En cours', status: 'EN_COURS' },
  { label: 'Entretiens', status: 'ENTRETIEN_PLANIFIE' },
  { label: 'Incomplets', status: 'INCOMPLET' },
  { label: 'Admis', status: 'ACCEPTEE' },
  { label: 'Refusés', status: 'REFUSEE' }
]

const STATUS_TONES: Record<string, Tone> = {
  BROUILLON: 'gray',
  SOUMISE: 'blue',
  EN_COURS: 'blue',
  ENTRETIEN_PLANIFIE: 'orange',
  ACCEPTEE: 'green',
  REFUSEE: 'gray',
  INCOMPLET: 'orange'
}

const STATUS_LABELS: Record<string, string> = {
  BROUILLON: 'Brouillon',
  SOUMISE: 'À étudier',
  EN_COURS: 'En cours',
  ENTRETIEN_PLANIFIE: 'Entretien planifié',
  ACCEPTEE: 'Admis',
  REFUSEE: 'Refusé',
  INCOMPLET: 'Incomplet'
}

export default function AdmissionsList() {
  const { showToast } = useToast()
  const [applications, setApplications] = useState<Application[]>([])
  const [tab, setTab] = useState(0)
  const [q, setQ] = useState('')
  const [instFilter, setInstFilter] = useState<'TOUTES' | 'IIT' | 'ISB'>('TOUTES')
  const [page, setPage] = useState(1)
  const pageSize = 8

  useEffect(() => {
    const refresh = () => {
      setApplications(getStoreApplications())
    }
    refresh()
    getApplications().then((apps) => {
      if (apps && apps.length > 0) setApplications(apps)
    }).catch(() => null)
    const unsub = subscribeToStore(refresh)
    return () => unsub()
  }, [])

  // Dynamic filtered list
  const filtered = useMemo(() => {
    return applications.filter((c) => {
      const targetTab = TABS[tab]
      const matchStatus = !targetTab.status || c.statut === targetTab.status
      const matchInst = instFilter === 'TOUTES' || c.institution === instFilter
      const searchTarget = `${c.candidatPrenom} ${c.candidatNom} ${c.id} ${c.candidatEmail} ${c.formationTitre}`.toLowerCase()
      const matchSearch = !q.trim() || searchTarget.includes(q.toLowerCase())
      return matchStatus && matchInst && matchSearch
    })
  }, [applications, tab, instFilter, q])

  // Pagination
  const totalPages = Math.ceil(filtered.length / pageSize) || 1
  const displayedRows = filtered.slice((page - 1) * pageSize, page * pageSize)

  // Stats calculation
  const totalReceived = applications.length
  const pendingReview = applications.filter((a) => a.statut === 'SOUMISE' || a.statut === 'EN_COURS').length
  const admittedCount = applications.filter((a) => a.statut === 'ACCEPTEE').length
  const incompleteCount = applications.filter((a) => a.statut === 'INCOMPLET').length

  const handleExportCSV = () => {
    const headers = 'Identifiant,Nom,Prenom,Email,Telephone,Etablissement,Formation,Statut,DateCreation\n'
    const csvContent =
      headers +
      filtered
        .map((a) =>
          `"${a.id}","${a.candidatNom}","${a.candidatPrenom}","${a.candidatEmail}","${a.candidatTelephone || ''}","${a.institution}","${a.formationTitre || ''}","${a.statut}","${a.dateCreation}"`
        )
        .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `candidatures_smartcampus_${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    showToast('Export CSV généré et téléchargé avec succès !', 'success')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-navy">
            Gestion des candidatures IIT & ISB
          </h1>
          <p className="text-xs text-muted mt-1">
            Pilotez les dossiers d'admission, planifiez les entretiens et enregistrez les décisions du jury.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="btn-outline text-xs py-2 px-3 flex items-center gap-1.5 font-semibold"
          >
            <IconDownload size={14} />
            Exporter la liste (CSV)
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
        <Stat
          label="Candidatures enregistrées"
          value={totalReceived}
          hint={`IIT : ${applications.filter((a) => a.institution === 'IIT').length} · ISB : ${applications.filter((a) => a.institution === 'ISB').length}`}
        />
        <Stat
          label="Dossiers à étudier"
          value={pendingReview}
          hint="En attente d'évaluation ou d'entretien"
        />
        <Stat
          label="Candidats admis"
          value={admittedCount}
          hint="Admissions définitives prononcées"
        />
        <Stat
          label="Dossiers incomplets"
          value={incompleteCount}
          hint="Pièces manquantes signalées"
        />
      </div>

      {/* Onglets par statut */}
      <div className="card p-1.5 flex flex-wrap gap-1 text-xs" role="tablist">
        {TABS.map((t, i) => {
          const count = applications.filter((a) => !t.status || a.statut === t.status).length
          return (
            <button
              key={t.label}
              role="tab"
              aria-selected={tab === i}
              onClick={() => {
                setTab(i)
                setPage(1)
              }}
              className={`rounded-md px-3 py-1.5 font-semibold transition-all flex items-center gap-1.5 ${
                tab === i ? 'bg-navy text-white shadow-sm' : 'text-muted hover:bg-canvas hover:text-navy'
              }`}
            >
              <span>{t.label}</span>
              <span className={`text-[10px] rounded px-1.5 py-0.2 ${tab === i ? 'bg-white/20 text-white' : 'bg-line text-muted'}`}>
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Recherche & Filtres */}
      <section className="card p-5 space-y-4">
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="relative flex-1 min-w-[260px]">
            <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted">
              <IconSearch size={14} />
            </span>
            <input
              type="search"
              className="input pl-8 text-xs py-2"
              placeholder="Rechercher par candidat, e-mail, formation ou identifiant (ex: SC-2027)..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(1)
              }}
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={instFilter}
              onChange={(e) => {
                setInstFilter(e.target.value as any)
                setPage(1)
              }}
              className="input text-xs py-2 w-auto font-semibold text-navy cursor-pointer"
            >
              <option value="TOUTES">Tous les établissements</option>
              <option value="IIT">IIT uniquement</option>
              <option value="ISB">ISB uniquement</option>
            </select>
          </div>
        </div>

        {/* Tableau des candidatures */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] uppercase text-muted border-b border-line bg-canvas/40">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Candidat</th>
                <th className="py-2.5 px-3 font-semibold">Formation demandée</th>
                <th className="py-2.5 px-3 font-semibold">Étab.</th>
                <th className="py-2.5 px-3 font-semibold">Date dépôt</th>
                <th className="py-2.5 px-3 font-semibold">Documents</th>
                <th className="py-2.5 px-3 font-semibold">Statut</th>
                <th className="py-2.5 px-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {displayedRows.map((c) => (
                <tr key={c.id} className="hover:bg-canvas/50 transition-colors">
                  <td className="py-3 px-3">
                    <p className="font-bold text-navy">{c.candidatPrenom} {c.candidatNom}</p>
                    <p className="text-[10px] text-muted">{c.id} · {c.candidatEmail}</p>
                  </td>
                  <td className="px-3">
                    <p className="font-medium text-navy truncate max-w-[220px]">{c.formationTitre}</p>
                    <p className="text-[10px] text-muted">{c.dernierDiplome || 'Baccalauréat'}</p>
                  </td>
                  <td className="px-3">
                    <span className="pill font-bold bg-navy text-white text-[10px]">{c.institution}</span>
                  </td>
                  <td className="px-3 text-muted">
                    {new Date(c.dateCreation).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-3">
                    <span className="text-[11px] font-semibold text-navy">
                      {c.documents?.length || 0} / 4 pièces
                    </span>
                  </td>
                  <td className="px-3">
                    <Badge tone={STATUS_TONES[c.statut] || 'gray'}>
                      {STATUS_LABELS[c.statut] || c.statut}
                    </Badge>
                  </td>
                  <td className="px-3 text-right">
                    <Link
                      to={`/service-admissions/candidatures/${c.id}`}
                      className="btn-outline text-xs py-1 px-3 font-semibold text-navy hover:bg-navy-light"
                    >
                      Évaluer →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!displayedRows.length && (
            <div className="py-12 text-center text-muted text-xs">
              Aucune candidature ne correspond à vos critères de recherche.
            </div>
          )}
        </div>

        {/* Pagination & Infos */}
        <div className="flex items-center justify-between border-t border-line pt-3 text-[11px] text-muted">
          <span>
            Affichage de {displayedRows.length ? (page - 1) * pageSize + 1 : 0} à{' '}
            {Math.min(page * pageSize, filtered.length)} sur {filtered.length} candidatures
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-2 py-1 rounded border border-line bg-white hover:bg-canvas disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Précédent
            </button>
            <span className="px-2 font-bold text-navy">
              Page {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-2 py-1 rounded border border-line bg-white hover:bg-canvas disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Suivant
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
