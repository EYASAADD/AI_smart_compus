import { Link } from 'react-router-dom'
import type { Formation } from '../types'
import { IconArrowRight } from './ui/Icons'

/** Carte du catalogue : nom, établissement et niveau, tels que renvoyés par l'API. */
export default function FormationCard({ f }: { f: Formation }) {
  return (
    <article className="card flex flex-col p-5 hover:border-navy/40 hover:shadow-md transition-all">
      <div className="flex items-center justify-between gap-2">
        <span className="pill font-bold bg-navy text-white">{f.institution}</span>
        {f.niveau && (
          <span className="text-[11px] font-semibold text-gold-dark bg-gold/10 px-2 py-0.5 rounded">{f.niveau}</span>
        )}
      </div>

      <h3 className="mt-4 flex-1 text-base font-bold text-navy leading-snug">
        <Link to={`/formations/${f.id}`} className="hover:text-gold-dark transition-colors">
          {f.titre}
        </Link>
      </h3>

      <div className="mt-5 flex justify-end border-t border-line pt-3 text-xs">
        <Link to={`/formations/${f.id}`} className="text-xs font-semibold text-navy hover:underline flex items-center gap-1">
          Détails
          <IconArrowRight size={12} />
        </Link>
      </div>
    </article>
  )
}
