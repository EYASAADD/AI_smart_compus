import type { ReactNode } from 'react'
import type { Tone } from '../../services/mock'

const tones: Record<Tone, string> = {
  blue: 'bg-navy-light text-navy',
  green: 'bg-emerald-50 text-emerald-700',
  orange: 'bg-amber-50 text-amber-700',
  gray: 'bg-slate-100 text-muted',
}
export default function Badge({ tone = 'blue', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>
}
