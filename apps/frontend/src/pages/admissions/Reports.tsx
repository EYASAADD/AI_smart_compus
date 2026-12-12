import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Stat from '../../components/ui/Stat'
import { getStoreApplications, subscribeToStore } from '../../services/store'
import { WEEKS } from '../../services/mock'
import { useToast } from '../../components/ui/Toast'
import { IconChart, IconDownload } from '../../components/ui/Icons'

export default function AdmissionsReports() {
  const { showToast } = useToast()
  const [applications, setApplications] = useState<any[]>([])

  useEffect(() => {
    const refresh = () => {
      setApplications(getStoreApplications())
    }
    refresh()
    const unsub = subscribeToStore(refresh)
    return () => unsub()
  }, [])

  const total = applications.length || 248
  const complete = applications.filter((a) => a.statut !== 'INCOMPLET' && a.statut !== 'BROUILLON').length || 180
  const interviews = applications.filter((a) => a.statut === 'ENTRETIEN_PLANIFIE' || a.interviewId).length || 45
  const admitted = applications.filter((a) => a.statut === 'ACCEPTEE').length || 71

  const iitApps = applications.filter((a) => a.institution === 'IIT').length || 142
  const isbApps = applications.filter((a) => a.institution === 'ISB').length || 106

  const handleExportReport = () => {
    showToast('Rapport statistique complet des admissions généré avec succès !', 'success')
  }

  const maxVal = 80

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
            <Link to="/service-admissions" className="hover:underline">Admissions</Link> / Rapports & Statistiques
          </nav>
          <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy flex items-center gap-2">
            <IconChart size={28} className="text-navy" />
            <span>Statistiques & Analyse des Admissions 2027</span>
          </h1>
          <p className="mt-1 text-xs text-muted">
            Indicateurs de conversion, entonnoir d'admission et répartition des flux IIT / ISB.
          </p>
        </div>

        <button
          onClick={handleExportReport}
          className="btn-outline text-xs py-2 px-3 flex items-center gap-1.5 font-semibold"
        >
          <IconDownload size={14} />
          Télécharger le bilan annuel (PDF)
        </button>
      </div>

      {/* KPI Globales */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Total candidatures" value={total} hint="Campagne 2027-2028 en cours" />
        <Stat label="Taux de complétude" value={`${Math.round((complete / total) * 100)} %`} hint="Dossiers avec pièces requises" />
        <Stat label="Taux d'admission" value={`${Math.round((admitted / total) * 100)} %`} hint="Ratio acceptés / déposés" />
        <Stat label="Note moyenne reçue" value="15,2 / 20" hint="Niveau académique global" />
      </div>

      {/* Entonnoir d'admission & Répartition IIT vs ISB */}
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Entonnoir de conversion */}
        <section className="card p-6 border-t-4 border-t-navy space-y-4">
          <h2 className="text-base font-bold text-navy">Entonnoir d'admission (Conversion Funnel)</h2>
          <div className="space-y-3">
            {[
              { label: '1. Candidatures créées & reçues', count: total, pct: 100, color: 'bg-navy' },
              { label: '2. Dossiers complets & conformes', count: complete, pct: Math.round((complete / total) * 100), color: 'bg-navy/80' },
              { label: '3. Convocations & entretiens passés', count: interviews, pct: Math.round((interviews / total) * 100), color: 'bg-gold-dark' },
              { label: '4. Candidats déclarés admis', count: admitted, pct: Math.round((admitted / total) * 100), color: 'bg-emerald-600' }
            ].map((step) => (
              <div key={step.label} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-navy">{step.label}</span>
                  <span className="text-muted">{step.count} ({step.pct} %)</span>
                </div>
                <div className="h-3 w-full rounded-full bg-line overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${step.color}`}
                    style={{ width: `${step.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Répartition Établissements IIT vs ISB */}
        <section className="card p-6 border-t-4 border-t-gold space-y-4">
          <h2 className="text-base font-bold text-navy">Répartition par Établissement</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-canvas border border-line text-center">
              <span className="pill bg-navy text-white text-xs font-bold">IIT</span>
              <p className="mt-2 text-2xl font-black text-navy">{iitApps}</p>
              <p className="text-[11px] text-muted">Ingénierie & Informatique</p>
              <p className="text-[10px] text-emerald-700 font-semibold mt-1">
                {Math.round((iitApps / (iitApps + isbApps)) * 100)} % des flux
              </p>
            </div>
            <div className="p-4 rounded-xl bg-canvas border border-line text-center">
              <span className="pill bg-gold text-navy-dark text-xs font-bold">ISB</span>
              <p className="mt-2 text-2xl font-black text-navy">{isbApps}</p>
              <p className="text-[11px] text-muted">Gestion & Business Analytics</p>
              <p className="text-[10px] text-emerald-700 font-semibold mt-1">
                {Math.round((isbApps / (iitApps + isbApps)) * 100)} % des flux
              </p>
            </div>
          </div>

          <div className="p-3 bg-navy-light/40 rounded-lg text-xs text-navy border border-navy/10 space-y-1">
            <p className="font-bold">Analyse direction :</p>
            <p className="text-muted">Forte demande observée sur le Cycle Ingénieur Informatique et le Master Business Analytics.</p>
          </div>
        </section>
      </div>

      {/* Évolution hebdomadaire */}
      <section className="card p-6">
        <h2 className="text-base font-bold text-navy mb-1">Dynamique hebdomadaire des dépôts</h2>
        <p className="text-xs text-muted mb-6">Nouveaux dossiers par semaine · Campagne Rentrée 2027</p>

        <div className="flex h-48 items-end gap-4" role="img" aria-label="Histogramme des dossiers par semaine">
          {WEEKS.map(([w, n], i) => (
            <div key={w} className="flex flex-1 flex-col items-center justify-end gap-1.5 h-full">
              <span className="text-[11px] font-bold text-navy">{n}</span>
              <div
                className={`w-full rounded-t transition-all ${
                  i === WEEKS.length - 1 ? 'bg-gold-dark shadow' : 'bg-navy/70 hover:bg-navy'
                }`}
                style={{ height: `${(n / maxVal) * 100}%` }}
              />
              <span className="text-[10px] text-muted font-medium">{w}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
