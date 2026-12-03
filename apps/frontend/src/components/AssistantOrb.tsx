// À placer dans : src/components/AssistantOrb.tsx
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { getUser } from '../services/auth'
import { createConversation, sendMessage } from '../services/conversations'
import type { Application } from '../types'
import { IconClose, IconBot } from './ui/Icons'

interface Msg {
  id: number
  from: 'user' | 'bot'
  text: string
}

function hint(app: Application | null): string {
  if (!app) return 'Besoin d’aide pour choisir votre formation ?'
  switch (app.statut) {
    case 'BROUILLON':
    case 'INCOMPLET':
      return 'Il manque des pièces ? Je peux vous aider.'
    case 'SOUMISE':
    case 'EN_COURS':
      return 'Votre dossier est en cours d’étude.'
    case 'ENTRETIEN_PLANIFIE':
      return 'Je peux vous préparer à l’entretien.'
    case 'ACCEPTEE':
      return 'Félicitations ! Parlons de la rentrée.'
    default:
      return 'Une question ? Je suis là.'
  }
}

const MAX_DIST = 280 // px : distance à partir de laquelle la boule commence à grandir
const MAX_SCALE = 1.9
const BUBBLE_DIST = 200 // px : distance d'affichage du message

export default function AssistantOrb({ app }: { app: Application | null }) {
  const prenom = getUser()?.prenom || ''
  const fullName = `${prenom} ${getUser()?.nom || ''}`.trim() || 'Candidat'

  const wrapRef = useRef<HTMLDivElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [showHint, setShowHint] = useState(false)
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [convId, setConvId] = useState<string | null>(null)
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      id: 0,
      from: 'bot',
      text: `Bonjour ${prenom || ''} ! Parlez-moi de vos centres d’intérêt ou de votre parcours, et je vous propose la formation idéale.`
    }
  ])

  // Grossit quand la souris s'approche, affiche le message
  useEffect(() => {
    if (open) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const onMove = (e: MouseEvent) => {
      const el = wrapRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2))
      const k = Math.max(0, 1 - d / MAX_DIST)
      setScale(reduce ? 1 : 1 + k * (MAX_SCALE - 1))
      setShowHint(d < BUBBLE_DIST)
    }
    const onLeave = () => {
      setScale(1)
      setShowHint(false)
    }
    window.addEventListener('mousemove', onMove)
    document.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [open])

  // Mobile (pas de survol) : le message apparaît une seule fois
  useEffect(() => {
    if (!window.matchMedia('(hover: none)').matches) return
    const t1 = setTimeout(() => setShowHint(true), 1200)
    const t2 = setTimeout(() => setShowHint(false), 5500)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [msgs, open])
  useEffect(() => {
  const openIt = () => setOpen(true)
  window.addEventListener('open_assistant', openIt)
  return () => window.removeEventListener('open_assistant', openIt)
}, [])

  const send = async (e: FormEvent) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    setInput('')
    setMsgs((m) => [...m, { id: Date.now(), from: 'user', text }])
    setBusy(true)
    try {
      let id = convId
      if (!id) {
        const c = await createConversation(fullName, 'Orientation & choix de parcours', 'ORIENTATION_IA')
        id = c.id
        setConvId(id)
      }
      const reply = await sendMessage(id, text, 'user', fullName)
      setMsgs((m) => [
        ...m,
        { id: Date.now() + 1, from: 'bot', text: reply?.text || 'Je n’ai pas pu répondre. Réessayez dans un instant.' }
      ])
    } catch (err) {
      const { status, message } = err as { status?: number; message?: string }
      // SA-25 : conversation expirée -> la prochaine question en démarre une nouvelle
      if (status === 410) setConvId(null)
      const texte =
        status === 410 || status === 429 ? message || 'Cette conversation ne peut plus continuer.' : 'Connexion impossible pour le moment. Réessayez.'
      setMsgs((m) => [...m, { id: Date.now() + 1, from: 'bot', text: texte }])
    } finally {
      setBusy(false)
    }
  }

  if (open) {
    return (
      <div
        role="dialog"
        aria-label="Assistant d’orientation"
        className="fixed bottom-4 right-4 z-50 flex h-[min(460px,70vh)] w-[min(360px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between bg-navy-dark px-4 py-3 text-white">
          <span className="flex items-center gap-2 text-sm font-bold">
            <IconBot size={18} /> Assistant SmartCampus
          </span>
          <button onClick={() => setOpen(false)} aria-label="Fermer l’assistant" className="p-1 hover:text-gold">
            <IconClose size={16} />
          </button>
        </header>

        <div ref={logRef} className="flex-1 space-y-2 overflow-y-auto p-3">
          {msgs.map((m) => (
            <p
              key={m.id}
              className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                m.from === 'user' ? 'ml-auto bg-navy text-white' : 'bg-navy-light text-ink'
              }`}
            >
              {m.text}
            </p>
          ))}
          {busy && <p className="w-fit rounded-2xl bg-navy-light px-3 py-2 text-xs text-muted">…</p>}
        </div>

        <form onSubmit={send} className="flex gap-2 border-t border-line p-2.5">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Posez votre question…"
            className="input flex-1 text-xs"
            autoFocus
          />
          <button type="submit" disabled={busy} className="btn-primary px-4 text-xs">
            Envoyer
          </button>
        </form>
      </div>
    )
  }

  return (
    <div ref={wrapRef} className="fixed bottom-6 right-6 z-40 h-16 w-16">
      <div
        role="status"
        className={`pointer-events-none absolute bottom-3 right-[4.75rem] w-60 rounded-2xl rounded-br-sm border border-line bg-white px-3.5 py-3 text-sm font-semibold text-navy shadow-xl transition-all duration-200 ${
          showHint ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`}
      >
        {hint(app)}
      </div>
      <button
        onClick={() => setOpen(true)}
        aria-label="Ouvrir l’assistant d’orientation"
        style={{ transform: `scale(${scale})`, transformOrigin: '100% 100%' }}
        className="relative grid h-16 w-16 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#FFE59A,#E5A50F_45%,#B87A00)] text-navy-dark shadow-xl transition-transform duration-100 ease-out"
      >
        <span className="absolute inset-0 animate-ping rounded-full bg-gold/40 motion-reduce:hidden" aria-hidden="true" />
        <IconBot size={26} className="relative" />
      </button>
    </div>
  )
}