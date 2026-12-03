// À placer dans : src/pages/candidat/Dashboard.tsx  (remplace tout le fichier)
import { Link } from 'react-router-dom'
import { getUser } from '../../services/auth'
import { useMyApplication, stageIndex } from '../../hooks/useMyApplication'
import { IconDocument } from '../../components/ui/Icons'
import type { Application } from '../../types'

const STAGES = ['Formation', 'Dossier', 'Entretien', 'Décision']
const DOCS_REQUIRED = 4

function cheer(app: Application | null, docsMissing: number): string {
  if (!app) return 'Une seule chose à faire aujourd’hui : choisir votre formation.'
  switch (app.statut) {
    case 'BROUILLON':
    case 'INCOMPLET':
      return docsMissing > 0
        ? `Plus que ${docsMissing} document${docsMissing > 1 ? 's' : ''} et votre dossier est complet.`
        : 'Votre dossier est prêt : il ne reste qu’à le valider.'
    case 'SOUMISE':
    case 'EN_COURS':
      return 'Votre dossier est entre de bonnes mains.'
    case 'ENTRETIEN_PLANIFIE':
      return 'Votre entretien approche. Respirez, vous êtes prêt(e).'
    case 'ACCEPTEE':
      return 'Toutes nos félicitations !'
    default:
      return 'Nous restons à vos côtés pour la suite.'
  }
}

function nextStep(app: Application | null, docsMissing: number) {
  if (!app)
    return {
      title: 'Choisissez votre formation',
      text: 'Parcourez le catalogue de l’IIT et de l’ISB, puis sélectionnez le parcours qui vous correspond.',
      cta: { label: 'Voir les formations', to: '/formations' },
      bar: false
    }
  switch (app.statut) {
    case 'BROUILLON':
    case 'INCOMPLET':
      return {
        title: 'Complétez votre dossier',
        text:
          docsMissing > 0
            ? `Il manque ${docsMissing} pièce${docsMissing > 1 ? 's' : ''} justificative${docsMissing > 1 ? 's' : ''}. Ajoutez-les pour pouvoir envoyer votre candidature.`
            : 'Vérifiez vos informations et validez votre consentement pour envoyer votre candidature.',
        cta: { label: docsMissing > 0 ? 'Ajouter mes documents' : 'Continuer mon dossier', to: docsMissing > 0 ? '/espace-candidat/documents' : '/espace-candidat/candidature' },
        bar: true
      }
    case 'SOUMISE':
    case 'EN_COURS':
      return {
        title: 'Nous étudions votre dossier',
        text: 'La commission vous répond sous quelques jours ouvrés. Vous serez prévenu(e) par e-mail à chaque étape.',
        cta: { label: 'Suivre ma candidature', to: '/espace-candidat/candidature' },
        bar: false
      }
    case 'ENTRETIEN_PLANIFIE':
      return {
        title: 'Préparez votre entretien',
        text: 'Votre créneau est réservé. Retrouvez la date, l’heure et le lien de connexion.',
        cta: { label: 'Voir mon entretien', to: '/espace-candidat/entretien' },
        bar: false
      }
    case 'ACCEPTEE':
      return {
        title: `Vous êtes admis(e) à l’${app.institution}`,
        text: `${app.formationTitre}. Consultez la décision et les prochaines démarches d’inscription.`,
        cta: { label: 'Voir ma décision', to: '/espace-candidat/candidature' },
        bar: false
      }
    default:
      return {
        title: 'Décision du jury',
        text: 'Votre candidature n’a pas été retenue cette fois. Vous pouvez explorer d’autres formations.',
        cta: { label: 'Voir les formations', to: '/formations' },
        bar: false
      }
  }
}

export default function Dashboard() {
  const user = getUser()
  const { app } = useMyApplication()

  const prenom = user?.prenom || 'Candidat'
  const docsUploaded = app?.documents?.length || 0
  const docsMissing = Math.max(0, DOCS_REQUIRED - docsUploaded)

  const profilOk = Boolean(
    app && app.candidatNom && app.candidatNom !== 'Candidat' && app.candidatPrenom && app.candidatTelephone
  )
  const progression =
    [profilOk, Boolean(app), docsUploaded >= DOCS_REQUIRED, Boolean(app?.consentementRgpd)].filter(Boolean).length * 25

  const cur = stageIndex(app)
  const step = nextStep(app, docsMissing)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Bandeau d'accueil */}
      <section className="flex items-center gap-5 overflow-hidden rounded-2xl bg-navy-dark p-6 md:p-8 text-white">
        <div className="hidden sm:grid h-20 w-20 shrink-0 place-items-center rounded-full bg-gold/15" aria-hidden="true">
          <svg width="44" height="44" viewBox="0 0 48 48" fill="none">
            <path d="M24 8 2 19l22 11 22-11L24 8Z" fill="#E5A50F" />
            <path d="M11 25v9c0 3 6 6 13 6s13-3 13-6v-9l-13 6.5L11 25Z" fill="#fff" opacity=".9" />
            <path d="M44 20v12" stroke="#E5A50F" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold leading-tight">
            Bienvenue {prenom}, votre avenir commence ici.
          </h1>
          <p className="mt-1 text-sm text-white/75">{cheer(app, docsMissing)}</p>
        </div>
      </section>

      {/* Parcours */}
      <ol className="flex" aria-label="Votre parcours">
        {STAGES.map((label, i) => {
          const done = i < cur
          const active = i === cur
          return (
            <li key={label} className="relative flex-1 text-center text-[11px] sm:text-xs font-semibold">
              {i > 0 && (
                <span
                  className={`absolute top-3 right-1/2 h-0.5 w-full ${i <= cur ? 'bg-navy' : 'bg-line'}`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative z-10 mx-auto mb-1 grid h-7 w-7 place-items-center rounded-full border-2 text-xs ${
                  done
                    ? 'border-navy bg-navy text-white'
                    : active
                    ? 'border-gold bg-white text-navy ring-4 ring-gold/25'
                    : 'border-line bg-white text-muted'
                }`}
              >
                {done ? '✓' : i + 1}
              </span>
              <span className={active ? 'text-navy' : 'text-muted'}>{label}</span>
            </li>
          )
        })}
      </ol>

      {/* Prochaine étape */}
      <section className="card p-6 md:p-8">
        <h2 className="text-xl md:text-2xl font-extrabold text-navy">{step.title}</h2>
        <p className="mt-2 max-w-xl text-sm text-muted leading-relaxed">{step.text}</p>

        {step.bar && (
          <div className="mt-4 max-w-sm">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-gold transition-all duration-500" style={{ width: `${progression}%` }} />
            </div>
            <p className="mt-1 text-right text-[11px] font-semibold text-muted">{progression} % complété</p>
          </div>
        )}

        {app?.decisionFinale && (
          <div
            className={`mt-4 rounded-lg border p-4 text-xs ${
              app.decisionFinale.decision === 'ADMIS'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            <p>{app.decisionFinale.motif}</p>
            <p className="mt-1 text-[10px] opacity-70">
              {app.decisionFinale.auteur} · {new Date(app.decisionFinale.date).toLocaleDateString('fr-FR')}
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={step.cta.to} className="btn-gold px-6 py-2.5 text-sm font-bold">
            {step.cta.label}
          </Link>
          {app && (
            <Link to="/espace-candidat/candidature" className="btn-outline px-5 py-2.5 text-sm">
              Mon dossier {app.id}
            </Link>

          )}
          {!app && (
  <button
    type="button"
    onClick={() => window.dispatchEvent(new Event('open_assistant'))}
    className="btn-outline px-5 py-2.5 text-sm"
  >
    Me faire conseiller
  </button>
)}
        </div>
      </section>

      {/* Documents : seulement s'il y en a */}
      {docsUploaded > 0 && (
        <section className="card p-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-sm font-bold text-navy">Mes pièces justificatives ({docsUploaded}/{DOCS_REQUIRED})</h2>
            <Link to="/espace-candidat/documents" className="text-xs font-semibold text-navy hover:underline">
              Tout gérer
            </Link>
          </div>
          <ul className="divide-y divide-line text-xs">
            {app!.documents!.slice(0, 4).map((d) => (
              <li key={d.id} className="flex items-center gap-2 py-2.5">
                <IconDocument size={16} className="text-navy" />
                <span className="font-semibold text-navy">{d.nom}</span>
                <span className="ml-auto text-[10px] text-muted">{d.statut === 'VALIDE' ? 'Conforme' : d.statut}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
