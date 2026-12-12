import { branding } from '../config/branding'

export default function Logo({ name, className = 'h-9' }: { name: 'iit' | 'isb'; className?: string }) {
  const src = branding[name]
  const label = name.toUpperCase()
  return src
    ? <img src={src} alt={`Logo ${label}`} className={`${className} w-auto object-contain`} />
    : <span className="rounded-md bg-navy-light px-2 py-1 text-[10px] text-muted">Logo {label}</span>
}
