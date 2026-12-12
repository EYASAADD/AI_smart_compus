import { Link } from 'react-router-dom'
import Logo from './Logo'
import type { ReactNode } from 'react'
import { IconCheck, IconArrowLeft } from './ui/Icons'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen md:grid-cols-[1fr_1.15fr]">
      <aside className="hidden flex-col bg-navy-light p-10 md:flex border-r border-line/60">
        <Link to="/" className="text-xl font-extrabold text-navy">SmartCampus AI</Link>
        <p className="text-[10px] font-bold text-muted uppercase tracking-wider mt-0.5">Admissions IIT & ISB</p>
        <div className="mt-6 flex gap-3 text-[10px] text-muted">
          <Logo name="iit" className="h-10" />
          <Logo name="isb" className="h-10" />
        </div>
        <h2 className="mt-16 text-4xl font-extrabold leading-tight text-navy">
          Votre ambition.<br />Notre engagement.
        </h2>
        <p className="mt-4 max-w-sm text-sm text-muted leading-relaxed">
          Un espace unique pour préparer votre avenir, suivre votre candidature et échanger avec les équipes pédagogiques de l'IIT et de l'ISB.
        </p>
        <ul className="card mt-12 space-y-3 p-5 text-xs font-semibold text-navy bg-white/80">
          {[
            'Un dossier dématérialisé accessible 24h/24',
            'Des documents certifiés et protégés',
            'Un suivi clair, jalon après jalon',
            'Un accompagnement d’orientation par IA'
          ].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <IconCheck size={14} className="text-emerald-600 shrink-0" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <p className="mt-auto pt-10 text-[10px] text-muted leading-relaxed">
          IIT — Institut International de Technologie<br />
          ISB — International School of Business<br />
          Université Privée Nord-Américaine (NAU)
        </p>
      </aside>
      <section className="flex flex-col bg-white px-6 sm:px-12 py-8">
        <div className="flex justify-between items-center text-xs text-navy">
          <Link to="/" className="font-semibold text-navy hover:underline flex items-center gap-1.5">
            <IconArrowLeft size={14} />
            Retour à l'accueil
          </Link>
          <span className="pill text-[10px] bg-canvas text-muted font-bold">FR</span>
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-8">{children}</div>
        <p className="text-[10px] text-muted text-center">
          Connexion sécurisée · Données personnelles protégées (Norme RGPD)
        </p>
      </section>
    </div>
  )
}
