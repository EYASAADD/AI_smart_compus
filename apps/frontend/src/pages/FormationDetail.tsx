import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { getFormationById } from '../services/formations'
import type { Formation } from '../types'
import { IconBot } from '../components/ui/Icons'

/**
 * Fiche d'une formation.
 * Décision d'équipe : seuls le nom, l'établissement et le niveau sont affichés. Durée, modalité,
 * conditions, frais, programme et débouchés sont donnés par l'assistant (RAG + LLM).
 */
export default function FormationDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const numId = Number(id)

  const [formation, setFormation] = useState<Formation | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!numId) {
      setLoading(false)
      return
    }
    setLoading(true)
    getFormationById(numId).then((f) => {
      setFormation(f ?? null)
      setLoading(false)
    })
  }, [numId])

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-16 text-center text-muted">Chargement de la formation...</div>
  }

  if (!formation) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-navy">Formation introuvable</h1>
        <p className="mt-2 text-sm text-muted">Cette formation n'existe pas ou n'est plus proposée.</p>
        <Link to="/formations" className="btn-primary mt-6">
          ← Retour au catalogue des formations
        </Link>
      </div>
    )
  }

  const handleApply = () => {
    const token = localStorage.getItem('token')
    navigate(token ? `/espace-candidat/candidature?formationId=${formation.id}` : `/inscription?formationId=${formation.id}`)
  }

  const ouvrirAssistant = () => window.dispatchEvent(new Event('open_assistant'))

  const infos = [
    { label: 'Établissement', valeur: formation.institution },
    { label: 'Niveau', valeur: formation.niveau }
  ]

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <nav className="text-xs text-muted mb-4" aria-label="Fil d'Ariane">
        <Link to="/" className="hover:underline">Accueil</Link> /{' '}
        <Link to="/formations" className="hover:underline">Nos formations</Link> /{' '}
        <span className="text-navy font-semibold">{formation.titre}</span>
      </nav>

      <div className="card p-6 md:p-8 border-t-4 border-t-gold shadow-sm">
        <span className="pill font-bold bg-navy text-white text-xs">{formation.institution}</span>
        <h1 className="mt-3 text-2xl md:text-4xl font-extrabold text-navy">{formation.titre}</h1>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-line py-4 text-xs">
          {infos.map((i) => (
            <div key={i.label}>
              <dt className="text-muted font-medium">{i.label}</dt>
              <dd className="font-bold text-navy mt-0.5">{i.valeur || 'À préciser'}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button onClick={handleApply} className="btn-gold px-8 py-2.5 text-sm font-bold shadow">
            Candidater à cette formation →
          </button>
          <button onClick={ouvrirAssistant} className="btn-outline text-xs py-2.5 flex items-center gap-2">
            <IconBot size={16} /> Poser une question à l'assistant
          </button>
        </div>
      </div>

      <div className="mt-6 card p-6 bg-navy-light/40 border border-navy/10">
        <h2 className="text-base font-bold text-navy">Durée, modalités, admission, frais, programme…</h2>
        <p className="mt-2 text-sm text-ink/80 leading-relaxed">
          L'assistant SmartCampus répond à vos questions sur cette formation à partir des informations officielles
          de l'IIT et de l'ISB : durée et modalités des études, conditions d'admission, pièces à fournir,
          frais de scolarité, programme et débouchés.
        </p>
        <button onClick={ouvrirAssistant} className="btn-primary mt-4 text-xs py-2.5 flex items-center gap-2">
          <IconBot size={16} /> Demander à l'assistant
        </button>
      </div>
    </div>
  )
}
