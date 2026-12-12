import { useState } from 'react'
import { Link } from 'react-router-dom'
import { IconDownload, IconCalendar } from '../components/ui/Icons'
import { useToast } from '../components/ui/Toast'

const steps = [
  {
    title: 'Créer votre espace candidat',
    desc: 'Renseignez votre adresse e-mail et sécurisez votre compte en quelques secondes. Un compte unique pour l’IIT et l’ISB.'
  },
  {
    title: 'Choisir votre établissement et votre formation',
    desc: 'Explorez le catalogue des formations, découvrez les conditions spécifiques et sélectionnez le parcours de votre choix.'
  },
  {
    title: 'Compléter et transmettre votre dossier',
    desc: 'Ajoutez vos informations personnelles, vos relevés de notes et déposez vos justificatifs en ligne (PDF, JPG, PNG).'
  },
  {
    title: 'Passer votre entretien et suivre la décision',
    desc: 'Choisissez un créneau d’entretien en visioconférence ou en présentiel. Recevez votre notification d’admission en ligne.'
  }
]

const initialChecklist = [
  { id: 'c1', label: 'Pièce d’identité officielle en cours de validité (CIN ou passeport)', checked: false },
  { id: 'c2', label: 'Dernier diplôme obtenu (Baccalauréat, Licence ou équivalent)', checked: false },
  { id: 'c3', label: 'Relevés de notes des 2 dernières années d’études', checked: false },
  { id: 'c4', label: 'Photo d’identité récente de face', checked: false },
  { id: 'c5', label: 'Curriculum Vitae (CV) à jour', checked: false }
]

const dates = [
  { label: 'Ouverture officielle de la campagne', date: '01 Mars 2027', status: 'En cours' },
  { label: 'Sessions d’entretiens & jurys', date: 'Au fil de l’eau (chaque semaine)', status: 'Actif' },
  { label: 'Date limite de dépôt premier tour', date: '15 Juillet 2027', status: 'À venir' },
  { label: 'Rentrée universitaire officielle', date: '15 Septembre 2027', status: 'À venir' }
]

export default function Admissions() {
  const { showToast } = useToast()
  const [checklist, setChecklist] = useState(initialChecklist)

  const toggleCheck = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    )
  }

  const completedCount = checklist.filter((c) => c.checked).length
  const progressPercent = Math.round((completedCount / checklist.length) * 100)

  const handleDownloadGuide = () => {
    showToast('Téléchargement du Guide d’admission 2027-2028 généré avec succès !', 'success')
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Fil d'Ariane */}
      <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
        <Link to="/" className="hover:underline">Accueil</Link> / Admissions
      </nav>

      {/* Hero Header */}
      <div className="mt-4">
        <span className="pill bg-gold/15 text-gold-dark font-bold">Campagne Rentrée 2027-2028</span>
        <h1 className="mt-2 text-3xl md:text-5xl font-extrabold text-navy">
          Votre parcours d'admission, <br />
          en toute simplicité.
        </h1>
        <p className="mt-3 text-sm text-muted max-w-2xl leading-relaxed">
          Préparez votre candidature en toute sérénité. Toutes vos démarches sont dématérialisées et centralisées sur la plateforme SmartCampus AI.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Link to="/inscription" className="btn-gold px-6 py-2.5 text-sm font-bold shadow">
            Commencer ma candidature →
          </Link>
          <button
            onClick={handleDownloadGuide}
            className="btn-outline flex items-center gap-2 text-xs py-2.5 px-4"
          >
            <IconDownload size={14} />
            Télécharger le Guide d'admission (PDF)
          </button>
        </div>
      </div>

      {/* Les étapes & La checklist interactive */}
      <div className="mt-10 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Étapes du processus */}
        <section className="card p-6 border-t-4 border-t-navy">
          <h2 className="text-lg font-bold text-navy">De votre projet à votre intégration</h2>
          <p className="text-xs text-muted mt-1">4 étapes balisées pour concrétiser votre inscription à l’IIT ou à l’ISB.</p>

          <ol className="mt-6 space-y-6">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-white text-xs font-bold shadow-sm">
                  0{i + 1}
                </span>
                <div>
                  <p className="text-sm font-bold text-navy">{s.title}</p>
                  <p className="mt-1 text-xs text-muted leading-relaxed">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Checklist interactive des justificatifs */}
        <aside className="card bg-navy-light/40 border border-navy/15 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy">Checklist des pièces</h2>
              <span className="pill bg-white text-navy font-bold text-[10px]">
                {completedCount} / {checklist.length} prêts
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Cochez les documents déjà en votre possession pour préparer votre dépôt.
            </p>

            {/* Barre de progression */}
            <div className="mt-4 h-2 w-full rounded-full bg-navy/10 overflow-hidden">
              <div
                className="h-full bg-navy transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="mt-1 text-right text-[10px] font-semibold text-navy">{progressPercent}% prêt</p>

            <ul className="mt-4 space-y-2.5">
              {checklist.map((item) => (
                <li key={item.id}>
                  <label className="flex items-start gap-2.5 text-xs text-ink cursor-pointer hover:text-navy">
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={() => toggleCheck(item.id)}
                      className="accent-navy h-4 w-4 rounded mt-0.5"
                    />
                    <span className={item.checked ? 'line-through text-muted' : 'font-medium'}>
                      {item.label}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 border-t border-navy/10 pt-4">
            <p className="text-[11px] text-muted leading-relaxed">
              Formats acceptés : PDF, JPG, PNG (10 Mo maximum par fichier).
            </p>
            <Link to="/inscription" className="btn-primary w-full text-center text-xs py-2 mt-3">
              Déposer mes documents en ligne →
            </Link>
          </div>
        </aside>
      </div>

      {/* Calendrier indicatif */}
      <section className="mt-8 card p-6">
        <div className="flex items-center gap-2 text-navy mb-4">
          <IconCalendar size={18} />
          <h2 className="text-base font-bold">Calendrier des Admissions 2027</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          {dates.map((d) => (
            <div key={d.label} className="p-4 rounded-lg bg-canvas border border-line">
              <span className="text-[10px] font-bold uppercase text-gold-dark">{d.status}</span>
              <p className="mt-1 font-extrabold text-navy text-sm">{d.date}</p>
              <p className="mt-1 text-xs text-muted">{d.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bannière de contact */}
      <section className="mt-8 card p-6 bg-navy text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">Une question spécifique sur votre profil ou vos diplômes ?</h3>
          <p className="text-xs text-white/80 mt-1">
            Les conseillers du service des admissions vous accompagnent du lundi au samedi.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/contact" className="btn-outline border-white/40 text-white bg-white/10 hover:bg-white/20 text-xs px-4 py-2">
            Nous contacter
          </Link>
          <Link to="/inscription" className="btn-gold text-xs px-5 py-2">
            Créer mon compte
          </Link>
        </div>
      </section>
    </div>
  )
}
