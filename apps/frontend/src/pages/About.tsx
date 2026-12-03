import { Link } from 'react-router-dom'
import Logo from '../components/Logo'
import { branding } from '../config/branding'
import { IconCheck, IconArrowRight } from '../components/ui/Icons'

const VALUES = [
  {
    title: 'Excellence Académique & Innovation',
    desc: 'Un enseignement inspiré des meilleures universités nord-américaines combinant rigueur théorique, ateliers pratiques et projets concrets.'
  },
  {
    title: 'Immersion Professionnelle & Stages',
    desc: 'Plus de 200 entreprises partenaires en Tunisie et à l’international pour accueillir nos étudiants en stages d’initiation, d’application et PFE.'
  },
  {
    title: 'Ouverture Internationale',
    desc: 'Des conventions académiques avec des universités partenaires au Canada, aux États-Unis et en Europe pour des semestres d’échange et doubles diplômes.'
  },
  {
    title: 'Accompagnement Personnalisé',
    desc: 'Un encadrement rapproché par des enseignants universitaires et des experts industriels, renforcé par la plateforme SmartCampus AI.'
  }
]

const STATS = [
  { label: 'Étudiants formés', value: '2 500+' },
  { label: 'Taux d’insertion professionnelle', value: '94 %' },
  { label: 'Entreprises partenaires', value: '200+' },
  { label: 'Diplômes accrédités', value: '100 %' }
]

export default function About() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Fil d'Ariane */}
      <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
        <Link to="/" className="hover:underline">Accueil</Link> / À propos
      </nav>

      {/* En-tête */}
      <div className="mt-4">
        <span className="pill bg-gold/10 text-gold-dark font-bold">North American Private University Co.</span>
        <h1 className="mt-3 text-3xl md:text-5xl font-extrabold text-navy">
          Former les leaders et innovateurs de demain.
        </h1>
        <p className="mt-4 max-w-3xl text-sm md:text-base text-muted leading-relaxed">
          Fondée à Sfax, l'Université Privée Nord-Américaine réunit deux établissements d'excellence :
          l'<strong>Institut International de Technologie (IIT)</strong> et l'<strong>International School of Business (ISB)</strong>,
          pour offrir un enseignement supérieur de classe mondiale en ingénierie, technologies numériques et management.
        </p>
      </div>

      {/* Chiffres clés */}
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="card p-5 text-center border-t-4 border-t-gold">
            <p className="text-3xl font-extrabold text-navy">{s.value}</p>
            <p className="mt-1 text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Présentation des deux écoles */}
      <div className="mt-12 grid gap-8 md:grid-cols-2">
        {/* IIT */}
        <section className="card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <Logo name="iit" className="h-10" />
              <span className="pill bg-navy text-white font-bold">IIT</span>
            </div>
            <h2 className="mt-4 text-xl font-bold text-navy">
              Institut International de Technologie
            </h2>
            <p className="mt-2 text-xs text-muted leading-relaxed">
              L'IIT forme des ingénieurs et des experts technologiques à la pointe des besoins industriels : génie informatique,
              systèmes intelligents, génie industriel, mécatronique et télécommunications.
            </p>
            <ul className="mt-4 space-y-2 text-xs text-ink/80">
              <li className="flex items-center gap-2">
                <IconCheck size={14} className="text-emerald-600 shrink-0" />
                <span>Cycle Ingénieur habilité par le Ministère de l’Enseignement Supérieur</span>
              </li>
              <li className="flex items-center gap-2">
                <IconCheck size={14} className="text-emerald-600 shrink-0" />
                <span>Laboratoires haute technologie & FabLab pour les projets concrets</span>
              </li>
              <li className="flex items-center gap-2">
                <IconCheck size={14} className="text-emerald-600 shrink-0" />
                <span>Certifications professionnelles intégrées (AWS, Cisco, Scrum, Microsoft)</span>
              </li>
            </ul>
          </div>
          <div className="mt-6 border-t border-line pt-4">
            <Link to="/formations" className="text-xs font-bold text-navy hover:underline flex items-center gap-1">
              Voir les programmes de l'IIT <IconArrowRight size={12} />
            </Link>
          </div>
        </section>

        {/* ISB */}
        <section className="card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <Logo name="isb" className="h-10" />
              <span className="pill bg-gold text-navy-dark font-bold">ISB</span>
            </div>
            <h2 className="mt-4 text-xl font-bold text-navy">
              International School of Business
            </h2>
            <p className="mt-2 text-xs text-muted leading-relaxed">
              L'ISB dispense un enseignement managérial moderne préparant aux carrières internationales dans la finance,
              l'analyse de données d'entreprise (Business Analytics), le marketing stratégique et la gestion des organisations.
            </p>
            <ul className="mt-4 space-y-2 text-xs text-ink/80">
              <li className="flex items-center gap-2">
                <IconCheck size={14} className="text-emerald-600 shrink-0" />
                <span>Licences et Masters professionnels tournés vers la décision stratégique</span>
              </li>
              <li className="flex items-center gap-2">
                <IconCheck size={14} className="text-emerald-600 shrink-0" />
                <span>Pédagogie active par études de cas réels et hackathons business</span>
              </li>
              <li className="flex items-center gap-2">
                <IconCheck size={14} className="text-emerald-600 shrink-0" />
                <span>Réseau actif de cadres dirigeants et de directeurs financiers partenaires</span>
              </li>
            </ul>
          </div>
          <div className="mt-6 border-t border-line pt-4">
            <Link to="/formations" className="text-xs font-bold text-navy hover:underline flex items-center gap-1">
              Voir les programmes de l'ISB <IconArrowRight size={12} />
            </Link>
          </div>
        </section>
      </div>

      {/* Nos valeurs fondamentales */}
      <div className="mt-12">
        <h2 className="text-2xl font-bold text-navy text-center">Nos Engagements & Valeurs</h2>
        <p className="mt-1 text-xs text-muted text-center max-w-xl mx-auto">
          Pourquoi plus de 2 500 diplômés ont choisi notre pôle universitaire pour construire leur carrière.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {VALUES.map((v) => (
            <div key={v.title} className="card p-5 bg-white border border-line">
              <h3 className="text-sm font-bold text-navy">{v.title}</h3>
              <p className="mt-2 text-xs text-muted leading-relaxed">{v.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Les campus de Sfax */}
      <section className="mt-12 card p-8 bg-gradient-to-br from-navy-light/70 to-canvas">
        <div className="grid gap-6 md:grid-cols-2 md:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-navy/70">Infrastructures Modernes</span>
            <h2 className="mt-2 text-2xl font-bold text-navy">Deux campus au cœur de Sfax</h2>
            <p className="mt-3 text-xs text-muted leading-relaxed">
              Nos deux campus offrent un cadre de vie et d'apprentissage stimulant : espaces de coworking, bibliothèques numériques,
              amphithéâtres connectés, cafétérias et installations sportives.
            </p>
            <div className="mt-4 space-y-3">
              <div className="rounded-lg bg-white p-3 border border-line text-xs">
                <p className="font-bold text-navy">Campus 1 : Route de Mharza km 1,5</p>
                <p className="text-muted text-[11px]">Salles de cours multimédias, administration générale et vie étudiante.</p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-line text-xs">
                <p className="font-bold text-navy">Campus 2 : Technopole El Ons, Route de Tunis km 10</p>
                <p className="text-muted text-[11px]">Pôle technologique, laboratoires R&D, incubateur et résidences partenaires.</p>
              </div>
            </div>
          </div>
          <div>
            {branding.campus && (
              <img
                src={branding.campus}
                alt="Campus universitaire"
                className="rounded-xl shadow-lg aspect-video object-cover w-full"
              />
            )}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <div className="mt-12 text-center card p-8 bg-navy text-white">
        <h2 className="text-2xl font-bold">Prêt à rejoindre notre communauté ?</h2>
        <p className="mt-2 text-xs text-white/80 max-w-lg mx-auto">
          Déposez votre dossier de candidature en ligne dès maintenant ou contactez nos équipes pour un entretien d'orientation.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/inscription" className="btn-gold text-xs px-6 py-2.5">
            Déposer ma candidature →
          </Link>
          <Link to="/contact" className="btn-outline text-xs px-6 py-2.5 border-white/40 text-white bg-white/10 hover:bg-white/20">
            Contacter nos conseillers
          </Link>
        </div>
      </div>
    </div>
  )
}
