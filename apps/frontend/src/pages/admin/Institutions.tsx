import { useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../../components/Logo'
import { useToast } from '../../components/ui/Toast'
import { IconBuilding, IconCheck } from '../../components/ui/Icons'

const ETABLISSEMENTS = [
  {
    code: 'IIT',
    nom: 'Institut International de Technologie',
    type: 'École d’Ingénieurs & Technologies',
    fondation: '2012',
    campus: 'Technopole El Ons, Route de Tunis km 10, Sfax',
    doyen: 'Pr. Chokri Ben Amar',
    contact: 'info@iit.tn · (+216) 74 46 50 20',
    departements: ['Génie Informatique & Systèmes Intelligents', 'Génie Industriel & Logistique', 'Génie Civil & Électromécanique'],
    formationsCount: 3,
    etudiantsCount: 1400
  },
  {
    code: 'ISB',
    nom: 'International School of Business',
    type: 'Grande École de Management & Finance',
    fondation: '2014',
    campus: 'Route de Mharza km 1,5, Sfax',
    doyen: 'Dr. Mounir Kammoun',
    contact: 'info@isb.ens.tn · (+216) 74 46 50 20',
    departements: ['Management & Stratégie', 'Finance d’Entreprise & Marchés', 'Business Analytics & Data Marketing'],
    formationsCount: 3,
    etudiantsCount: 1100
  }
]

export default function AdminInstitutions() {
  const { showToast } = useToast()
  const [etablissements] = useState(ETABLISSEMENTS)

  const handleUpdate = (code: string) => {
    showToast(`Configuration de l'établissement ${code} synchronisée.`, 'success')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div>
        <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
          <Link to="/administration" className="hover:underline">Administration</Link> / Établissements
        </nav>
        <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy flex items-center gap-2">
          <IconBuilding size={28} className="text-navy" />
          <span>Établissements IIT & ISB</span>
        </h1>
        <p className="mt-1 text-xs text-muted">
          Configuration institutionnelle, gouvernance académique et campus de la North American Private University.
        </p>
      </div>

      {/* Cartes des établissements */}
      <div className="grid gap-6 md:grid-cols-2">
        {etablissements.map((etab) => (
          <section key={etab.code} className="card p-6 border-t-4 border-t-navy space-y-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <Logo name={etab.code.toLowerCase() as any} className="h-10" />
                <span className="pill font-bold bg-navy text-white text-xs">{etab.code}</span>
              </div>

              <h2 className="mt-3 text-lg font-bold text-navy">{etab.nom}</h2>
              <p className="text-xs text-muted">{etab.type} · Fondation {etab.fondation}</p>

              <div className="mt-4 space-y-2 text-xs text-ink/80 border-y border-line py-3">
                <p>
                  <strong className="text-navy">Campus : </strong>
                  {etab.campus}
                </p>
                <p>
                  <strong className="text-navy">Direction académique : </strong>
                  {etab.doyen}
                </p>
                <p>
                  <strong className="text-navy">Coordonnées : </strong>
                  {etab.contact}
                </p>
              </div>

              <div className="mt-4 space-y-1.5">
                <p className="text-xs font-bold text-navy uppercase">Départements d'enseignement :</p>
                <ul className="space-y-1 text-xs text-muted">
                  {etab.departements.map((d) => (
                    <li key={d} className="flex items-center gap-2">
                      <IconCheck size={12} className="text-gold-dark shrink-0" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-line flex items-center justify-between">
              <span className="text-xs font-bold text-navy">
                {etab.formationsCount} formations · {etab.etudiantsCount} étudiants
              </span>
              <button
                onClick={() => handleUpdate(etab.code)}
                className="btn-outline text-xs py-1.5 px-3 font-semibold text-navy hover:bg-navy-light"
              >
                Mettre à jour les paramètres
              </button>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
