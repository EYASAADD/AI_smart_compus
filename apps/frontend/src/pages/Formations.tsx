import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import FormationCard from '../components/FormationCard'
import { getFormations } from '../services/formations'
import type { Formation, Institution } from '../types'
import { IconSearch, IconClose } from '../components/ui/Icons'

const INSTITUTIONS: Institution[] = ['IIT', 'ISB']

function toggle(list: string[], v: string): string[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v]
}

function FilterGroup({
  title,
  items,
  selected,
  onChange
}: {
  title: string
  items: string[]
  selected: string[]
  onChange: (v: string[]) => void
}) {
  return (
    <fieldset className="mt-4">
      <legend className="mb-2 text-xs font-bold text-navy uppercase tracking-wider">{title}</legend>
      <div className="space-y-1.5">
        {items.map((i) => (
          <label key={i} className="flex items-center gap-2 text-xs text-ink/80 cursor-pointer hover:text-navy">
            <input
              type="checkbox"
              className="accent-navy h-3.5 w-3.5 rounded"
              checked={selected.includes(i)}
              onChange={() => onChange(toggle(selected, i))}
            />
            <span>{i}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default function Formations() {
  const [searchParams] = useSearchParams()
  const initialInst = searchParams.get('inst')

  const [all, setAll] = useState<Formation[]>([])
  const [q, setQ] = useState('')
  const [inst, setInst] = useState<string[]>(initialInst ? [initialInst] : [])
  const [dip, setDip] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  // Les niveaux proposés dans le filtre sont ceux présents dans le catalogue réel.
  const niveaux = useMemo(() => [...new Set(all.map((f) => f.niveau).filter(Boolean))].sort(), [all])

  useEffect(() => {
    getFormations().then((f) => {
      setAll(f)
      setLoading(false)
    })
  }, [])

  const list = useMemo(() => {
    return all.filter((f) => {
      const matchInst = !inst.length || inst.includes(f.institution)
      const matchDip = !dip.length || dip.includes(f.niveau)
      const searchTarget = `${f.titre} ${f.institution} ${f.niveau}`.toLowerCase()
      const matchQuery = !q.trim() || searchTarget.includes(q.toLowerCase())
      return matchInst && matchDip && matchQuery
    })
  }, [all, inst, dip, q])

  const resetFilters = () => {
    setInst([])
    setDip([])
    setQ('')
  }

  const hasActiveFilters = inst.length > 0 || dip.length > 0 || q.length > 0

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Fil d'Ariane */}
      <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
        <Link to="/" className="hover:underline">Accueil</Link> / Nos formations
      </nav>

      {/* Header */}
      <div className="mt-4">
        <span className="pill bg-gold/10 text-gold-dark font-bold">Catalogue des formations</span>
        <h1 className="mt-2 text-3xl md:text-4xl font-extrabold text-navy">
          Trouvez la formation qui vous ressemble.
        </h1>
        <p className="mt-2 text-sm text-muted max-w-2xl">
          Explorez les cursus d’ingénierie et de management proposés par l’IIT et l’ISB. Des diplômes accrédités pour propulser votre carrière.
        </p>
      </div>

      {/* Barre de recherche principale */}
      <div className="mt-6 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[280px]">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted">
            <IconSearch size={16} />
          </span>
          <input
            type="search"
            className="input pl-9 pr-4 py-2.5 text-sm"
            placeholder="Rechercher par mot-clé (ex: informatique, finance, ingénieur...)"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Rechercher une formation"
          />
        </div>

        <select
          className="input w-auto text-xs py-2.5 font-semibold text-navy cursor-pointer"
          value={inst[0] ?? ''}
          onChange={(e) => setInst(e.target.value ? [e.target.value] : [])}
          aria-label="Filtrer par établissement"
        >
          <option value="">Tous les établissements (IIT & ISB)</option>
          {INSTITUTIONS.map((i) => (
            <option key={i} value={i}>{i} uniquement</option>
          ))}
        </select>
      </div>

      {/* Layout Grille & Sidebar Filtres */}
      <div className="mt-6 grid gap-6 md:grid-cols-[230px_1fr]">
        {/* Sidebar filtres */}
        <aside className="card h-fit p-5 border border-line">
          <div className="flex items-center justify-between pb-3 border-b border-line">
            <p className="text-xs font-bold text-navy uppercase tracking-wider">Filtres avancés</p>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="text-[11px] font-semibold text-red-600 hover:underline flex items-center gap-1"
              >
                <IconClose size={12} />
                Réinitialiser
              </button>
            )}
          </div>

          <FilterGroup
            title="Établissement"
            items={INSTITUTIONS}
            selected={inst}
            onChange={setInst}
          />

          {niveaux.length > 0 && (
            <FilterGroup title="Niveau" items={niveaux} selected={dip} onChange={setDip} />
          )}

          <div className="mt-6 pt-4 border-t border-line text-xs text-muted space-y-2">
            <p className="font-semibold text-navy">Besoin d'orientation ?</p>
            <p className="text-[11px]">Notre assistant virtuel peut vous conseiller selon vos notes et vos passions.</p>
            <Link to="/espace-candidat/orientation" className="btn-outline w-full text-center text-xs py-1.5 mt-1">
              Conseiller IA →
            </Link>
          </div>
        </aside>

        {/* Liste des formations */}
        <section aria-live="polite">
          <div className="mb-4 flex items-center justify-between text-xs">
            <span className="font-bold text-navy">
              {loading ? 'Chargement...' : `${list.length} formation${list.length > 1 ? 's' : ''} disponible${list.length > 1 ? 's' : ''}`}
            </span>
            <span className="text-muted">Campagne Rentrée 2027-2028</span>
          </div>

          {loading ? (
            <div className="card p-12 text-center text-muted text-sm">
              Chargement des formations en cours...
            </div>
          ) : list.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {list.map((f) => (
                <FormationCard key={f.id} f={f} />
              ))}
            </div>
          ) : (
            <div className="card p-8 text-center border-dashed border-2">
              <p className="font-bold text-navy text-sm">Aucune formation ne correspond à vos critères.</p>
              <p className="mt-1 text-xs text-muted">Essayez de modifier vos filtres ou de vider la recherche.</p>
              <button onClick={resetFilters} className="btn-outline text-xs mt-4">
                Effacer tous les filtres
              </button>
            </div>
          )}

          <div className="mt-10 card p-6 bg-navy-light/40 border border-navy/10 text-center">
            <h3 className="text-sm font-bold text-navy">Vous ne trouvez pas la formation souhaitée ?</h3>
            <p className="mt-1 text-xs text-muted">
              Le service des admissions étudie les parcours sur mesure et les admissions par équivalence.
            </p>
            <div className="mt-3 flex justify-center gap-3">
              <Link to="/contact" className="btn-outline text-xs py-1.5 px-4">
                Contacter un conseiller
              </Link>
              <Link to="/inscription" className="btn-primary text-xs py-1.5 px-4">
                Créer un dossier spontané
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
