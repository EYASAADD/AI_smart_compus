import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import FormationCard from '../components/FormationCard'
import Logo from '../components/Logo'
import Section from '../components/ui/Section'
import { branding } from '../config/branding'
import { getFormations } from '../services/formations'
import type { Formation } from '../types'
import { IconBot } from '../components/ui/Icons'

const steps = [
  ['Créez votre compte', 'Un espace personnalisé sécurisé pour piloter votre candidature.'],
  ['Choisissez votre formation', "Explorez les parcours d'excellence à l'IIT et à l'ISB."],
  ['Complétez votre dossier', 'Renseignez vos résultats académiques et déposez vos justificatifs.'],
  ['Suivez votre admission', 'Recevez vos convocations aux entretiens et décisions en temps réel.']
]

const faq = [
  [
    'Quelles sont les pièces requises pour candidater ?',
    "Les pièces indispensables sont : pièce d'identité officielle en cours de validité, relevés de notes des années précédentes, copie du dernier diplôme obtenu et un CV à jour. Selon les formations de Master ou Cycle Ingénieur, une lettre de motivation peut être requise."
  ],
  [
    'Puis-je enregistrer ma candidature en brouillon et la reprendre plus tard ?',
    'Absolument. Votre progression est automatiquement sauvegardée dans votre espace candidat à chaque étape.'
  ],
  [
    'Comment se déroulent les entretiens de sélection ?',
    "Dès que votre dossier est déclaré admissible, vous pouvez choisir votre créneau d'entretien directement en ligne. Les entretiens ont lieu en visioconférence ou en présentiel sur nos campus de Sfax."
  ],
  [
    "Puis-je candidater à la fois à l'IIT et à l'ISB ?",
    "Oui. Votre compte unique SmartCampus AI vous permet de découvrir et de postuler aux formations technologiques de l'IIT et managériales de l'ISB."
  ]
]

export default function Home() {
  const [formations, setFormations] = useState<Formation[]>([])
  const [open, setOpen] = useState<number | null>(0)

  useEffect(() => {
    getFormations().then((f) => setFormations(f.slice(0, 3)))
  }, [])

  return (
    <>
      {/* Hero Section */}
      <section className="bg-navy-dark text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#E5A50F_1px,transparent_1px)] [background-size:16px_16px]" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-[1.1fr_1fr] md:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-semibold text-gold">
              <span className="h-2 w-2 rounded-full bg-gold animate-pulse" />
              Admissions ouvertes · Rentrée Universitaire 2027-2028
            </div>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.15] md:text-5xl lg:text-6xl">
              Votre avenir <br />
              <span className="text-gold">commence ici.</span>
            </h1>

            <p className="mt-4 text-lg font-medium text-white/90">
              Deux grandes écoles. Un monde d’opportunités.
            </p>
            <p className="mt-2 max-w-md text-sm text-white/70 leading-relaxed">
              Rejoignez l’Institut International de Technologie (IIT) ou l’International School of Business (ISB). Une candidature 100% en ligne, fluide et accompagnée par l'IA.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/inscription"
                className="btn-gold px-8 py-3 text-base shadow-lg hover:shadow-gold/20"
              >
                Déposer ma candidature
              </Link>
              <Link
                to="/formations"
                className="btn-outline border-white/30 bg-white/10 text-white hover:bg-white/20 px-6 py-3 text-base"
              >
                Explorer le catalogue
              </Link>
            </div>
          </div>

          <div className="relative pb-6">
            <div className="relative overflow-hidden rounded-2xl border-2 border-white/15 shadow-2xl">
              {branding.campus ? (
                <img
                  src={branding.campus}
                  alt="Campus NAU Sfax - IIT & ISB"
                  className="block aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center bg-white/5 text-center text-sm text-white/60">
                  Campus NAU Sfax
                </div>
              )}
            </div>

            <div className="absolute -bottom-2 left-4 right-4 z-20 rounded-xl border border-white/20 bg-navy-dark/95 backdrop-blur p-4 md:left-auto md:w-80 shadow-xl">
              <div className="flex items-center justify-between text-[11px] font-semibold text-gold">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Inscriptions ouvertes
                </span>
                <span>Rentrée 2027</span>
              </div>
              <p className="mt-2 text-sm font-bold text-white">Cycle Ingénieur & Masters Spécialisés</p>
              <p className="text-xs text-white/70">IIT & ISB · Diplômes reconnus internationalement</p>
            </div>
          </div>
        </div>
      </section>

      {/* Partenariat IIT & ISB */}
      <div className="border-y border-line bg-white shadow-sm">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-3 md:items-center">
          <div>
            <p className="text-base font-bold text-navy">L'Excellence universitaire nord-américaine.</p>
            <p className="text-xs text-muted">Au cœur de la métropole économique de Sfax.</p>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-canvas border border-line">
            <Logo name="iit" className="h-10" />
            <div>
              <p className="font-bold text-sm text-navy">IIT</p>
              <p className="text-xs text-muted">Institut International de Technologie</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-canvas border border-line">
            <Logo name="isb" className="h-10" />
            <div>
              <p className="font-bold text-sm text-navy">ISB</p>
              <p className="text-xs text-muted">International School of Business</p>
            </div>
          </div>
        </div>
      </div>

      {/* Formations vedettes */}
      <Section
        eyebrow="Nos Formations Phares"
        title="Des programmes conçus pour vos ambitions."
        subtitle="Technologie, génie logiciel, intelligence artificielle ou management stratégique : trouvez la voie de votre succès."
      >
        <div className="grid gap-6 md:grid-cols-3">
          {formations.map((f) => (
            <FormationCard key={f.id} f={f} />
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link to="/formations" className="btn-primary px-6 py-2.5">
            Consulter toutes les formations ({formations.length ? '6' : '...'})
          </Link>
        </div>
      </Section>

      {/* Processus d'admission en 4 étapes */}
      <Section
        eyebrow="Admission Simplifiée"
        title="Votre candidature en 4 étapes claires."
        subtitle="Une plateforme unifiée, du premier clic jusqu'à votre admission finale."
      >
        <ol className="grid gap-6 md:grid-cols-4">
          {steps.map(([t, d], i) => (
            <li key={t} className="card p-5 border-t-4 border-t-gold relative">
              <span className="text-2xl font-black text-navy/20 block mb-2">0{i + 1}</span>
              <p className="font-bold text-navy text-sm">{t}</p>
              <p className="mt-2 text-xs text-muted leading-relaxed">{d}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Orientation IA Banner */}
      <section className="mx-auto max-w-6xl px-4 py-4">
        <div className="card grid gap-6 bg-gradient-to-r from-navy-light via-white to-canvas p-8 md:grid-cols-2 md:items-center border border-navy/20">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-navy mb-2">
              <IconBot size={18} className="text-navy" />
              <span>Orientation Intelligente SmartCampus AI</span>
            </div>
            <h2 className="text-2xl font-bold text-navy">Besoin d'aide pour choisir votre parcours ?</h2>
            <p className="mt-2 text-xs text-muted leading-relaxed">
              Discutez avec notre assistant virtuel pour découvrir le programme le plus adapté à vos compétences et à vos ambitions professionnelles.
            </p>
            <div className="mt-5 flex gap-3">
              <Link to="/espace-candidat/orientation" className="btn-primary text-xs">
                Lancer le conseiller virtuel →
              </Link>
              <Link to="/a-propos" className="btn-outline text-xs">
                Découvrir l'université
              </Link>
            </div>
          </div>
          <div className="card p-5 bg-white shadow-sm border border-line space-y-3">
            <p className="text-xs font-bold text-navy">Exemples de questions fréquentes :</p>
            <p className="rounded bg-canvas p-2.5 text-xs text-muted italic">
              "Puis-je intégrer le Cycle ingénieur avec un diplôme de technicien supérieur ?"
            </p>
            <p className="rounded bg-canvas p-2.5 text-xs text-muted italic">
              "Quelles sont les opportunités de carrière après le Master Business Analytics ?"
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <Section eyebrow="Foire Aux Questions" title="Vos questions, nos réponses.">
        <div className="card divide-y divide-line">
          {faq.map(([q, a], i) => (
            <div key={q} className="p-4">
              <button
                className="flex w-full items-center justify-between text-left text-sm font-semibold text-navy hover:text-gold-dark transition-colors"
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? null : i)}
              >
                <span>{q}</span>
                <span className="font-bold text-lg text-muted shrink-0 ml-4">
                  {open === i ? '−' : '+'}
                </span>
              </button>
              {open === i && (
                <p className="mt-3 text-xs text-muted leading-relaxed border-t border-line/40 pt-3">
                  {a}
                </p>
              )}
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}
