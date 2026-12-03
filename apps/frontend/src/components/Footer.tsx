import { Link } from 'react-router-dom'
import { branding } from '../config/branding'

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer className="border-t-4 border-gold bg-white text-ink">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-3 md:items-start">
        {/* Colonne 1 : À propos & Liens rapides */}
        <div>
          <h3 className="text-lg font-bold leading-snug text-navy">Université Privée Nord-Américaine (NAU)</h3>
          <p className="mt-2 text-xs text-muted leading-relaxed">
            Pôle d'excellence universitaire réunissant l'Institut International de Technologie (IIT) et l'International School of Business (ISB).
          </p>
          <address className="mt-4 space-y-1 text-xs not-italic text-muted">
            <p className="font-semibold text-ink">Campus 1 : Route Mharza km 1,5, Sfax</p>
            <p className="font-semibold text-ink">Campus 2 : Technopole El Ons, Route de Tunis km 10, Sfax</p>
          </address>
          <ul className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-navy">
            <li><Link to="/formations" className="hover:underline">Formations</Link></li>
            <li><Link to="/admissions" className="hover:underline">Admissions</Link></li>
            <li><Link to="/a-propos" className="hover:underline">À propos</Link></li>
            <li><Link to="/contact" className="hover:underline">Contact</Link></li>
          </ul>
        </div>

        {/* Colonne 2 : Logo NAU & Établissements */}
        <div className="flex flex-col items-center justify-center text-center">
          {branding.nau ? (
            <img
              src={branding.nau}
              alt="North American Private University Co. – Sfax, Tunisia"
              className="max-h-28 w-auto object-contain"
            />
          ) : (
            <p className="text-center text-base font-bold text-navy">
              North American Private University Co.<br />
              <span className="text-xs font-semibold text-gold">SFAX · TUNISIE</span>
            </p>
          )}
          <div className="mt-4 flex gap-4 text-[11px] font-semibold text-muted">
            <span className="rounded bg-canvas px-2.5 py-1 border border-line">IIT · Ingénierie & Tech</span>
            <span className="rounded bg-canvas px-2.5 py-1 border border-line">ISB · Business School</span>
          </div>
        </div>

        {/* Colonne 3 : Contact & Permanence */}
        <div className="md:pl-6">
          <h3 className="text-lg font-bold text-navy">Service des Admissions</h3>
          <p className="mt-2 text-xs text-muted">
            Nos conseillers sont disponibles du Lundi au Vendredi de 8h30 à 17h00 et le Samedi de 8h30 à 13h00.
          </p>
          <ul className="mt-4 space-y-2 text-xs text-muted">
            <li>
              <span className="font-semibold text-ink">Téléphone : </span>
              <a href="tel:+21674465020" className="text-navy font-bold hover:underline">
                (+216) 74 46 50 20
              </a>
            </li>
            <li>
              <span className="font-semibold text-ink">E-mail NAU : </span>
              <a href="mailto:info@nau.tn" className="text-navy hover:underline">info@nau.tn</a>
            </li>
            <li>
              <span className="font-semibold text-ink">E-mail IIT : </span>
              <a href="mailto:info@iit.tn" className="text-navy hover:underline">info@iit.tn</a>
            </li>
            <li>
              <span className="font-semibold text-ink">E-mail ISB : </span>
              <a href="mailto:info@isb.ens.tn" className="text-navy hover:underline">info@isb.ens.tn</a>
            </li>
          </ul>
        </div>
      </div>

      {/* Barre inférieure */}
      <div className="relative border-t border-line bg-canvas px-4 py-4 text-center text-xs text-muted">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <p>
            Droits d'auteur © 2026 NAU | Plateforme SmartCampus AI – Tous droits réservés.
          </p>
          <button
            onClick={scrollToTop}
            aria-label="Retour en haut de la page"
            className="flex h-8 w-8 items-center justify-center rounded-md bg-navy text-white hover:bg-navy-dark transition-colors"
            title="Haut de page"
          >
            ↑
          </button>
        </div>
      </div>
    </footer>
  )
}
