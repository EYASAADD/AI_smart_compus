import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { getUser } from '../../services/auth'
import {
  sendMessage
} from '../../services/conversations'
import {
  getStoreConversations,
  sendStoreMessage,
  createStoreConversation,
  subscribeToStore
} from '../../services/store'
import type { Conversation } from '../../types'
import { IconBot } from '../../components/ui/Icons'

const PROMPT_SUGGESTIONS = [
  'Quels sont les débouchés du Cycle ingénieur en informatique de l’IIT ?',
  'Quelle est la différence entre la Licence ISB et le Master Business Analytics ?',
  'Existe-t-il des bourses d’excellence pour les bacheliers avec mention ?',
  'Quelles sont les conditions d’admission pour les étudiants internationaux ?',
  'Comment préparer mon entretien de sélection ?'
]

export default function OrientationPage() {
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [inputText, setInputText] = useState('')
  const [typing, setTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const refresh = () => {
      const u = getUser()
      const convs = getStoreConversations()
      let aiConv = convs.find((c) => c.type === 'ORIENTATION_IA')
      if (!aiConv) {
        aiConv = createStoreConversation(
          u ? `${u.prenom} ${u.nom}` : 'Candidat',
          'Orientation & choix de parcours',
          'ORIENTATION_IA'
        )
      }
      setConversation(aiConv)
    }

    refresh()
    const unsub = subscribeToStore(refresh)
    return () => unsub()
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation?.messages, typing])

  const generateAiReply = (userQuery: string): string => {
    const q = userQuery.toLowerCase()
    if (q.includes('ingénieur') || q.includes('informatique') || q.includes('iit')) {
      return (
        "Le **Cycle ingénieur en informatique de l’IIT** (Bac+5) est un cursus réputé axé sur le génie logiciel, le Cloud, la cybersécurité et l'intelligence artificielle.\n\n" +
        "• **Débouchés clés** : Lead Developer Full-Stack, Ingénieur IA/ML, Architecte Cloud & DevOps, Chef de projet IT.\n" +
        "• **Partenariats** : Projets avec plus de 200 entreprises partenaires à Sfax et à l'international.\n" +
        "• **Conditions** : Avoir validé 2 années post-bac (Prépas, Licence scientifique ou BTS/DUT admissible sur dossier)."
      )
    }
    if (q.includes('isb') || q.includes('gestion') || q.includes('business') || q.includes('analytics') || q.includes('finance')) {
      return (
        "L'**International School of Business (ISB)** propose des cursus managériaux d'élite :\n\n" +
        "• **Licence en Sciences de Gestion** (Bac+3) : bases solides en gestion d'entreprise, comptabilité, finance et marketing stratégique.\n" +
        "• **Master Business Analytics** (Bac+5) : modélisation de données, Business Intelligence (Power BI, Python), aide à la décision pour dirigeants.\n" +
        "• **Master Finance** (Bac+5) : marchés de capitaux, audit et ingénierie financière internationale."
      )
    }
    if (q.includes('bourse') || q.includes('tarif') || q.includes('frais') || q.includes('prix')) {
      return (
        "Concernant les **tarifs et financements** à l'IIT et à l'ISB :\n\n" +
        "• **IIT** : Frais de scolarité de 5 200 à 6 800 TND / an selon le niveau (Licence ou Cycle ingénieur).\n" +
        "• **ISB** : Frais de scolarité de 4 800 à 6 200 TND / an (Licence ou Master).\n" +
        "• **Bourses au mérite** : Réductions accordées aux bacheliers avec mention Très Bien, bourses partenaires entreprises et remise fratrie (-10%)."
      )
    }
    if (q.includes('entretien') || q.includes('sélection') || q.includes('jury')) {
      return (
        "Pour l'**entretien de sélection** :\n\n" +
        "1. Rendez-vous sur la page **Mon entretien** pour choisir votre créneau en visioconférence ou sur le campus Technopole.\n" +
        "2. L'échange dure environ 30 à 45 minutes avec un enseignant-chercheur.\n" +
        "3. Préparez un mot sur votre projet professionnel, vos motivations et la cohérence de votre parcours !"
      )
    }
    return (
      "Merci pour votre question ! À l’Université Privée Nord-Américaine (IIT & ISB), nous vous accompagnons à chaque étape. " +
      "Pour une étude personnalisée de votre dossier, vous pouvez compléter votre profil dans l'onglet **Ma candidature** ou nous poser des questions précises sur une formation spécifique !"
    )
  }

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || inputText.trim()
    if (!text || !conversation) return

    const u = getUser()
    const senderName = u ? `${u.prenom} ${u.nom}` : 'Candidat'

    setInputText('')
    setTyping(true)

    try {
      const resMsg = await sendMessage(conversation.id, text, 'user', senderName)
      if (resMsg && resMsg.sender === 'assistant') {
        setTyping(false)
        return
      }
    } catch {
      // Fallback local
    }

    setTimeout(() => {
      const reply = generateAiReply(text)
      sendStoreMessage(conversation.id, reply, 'assistant', 'Assistant IA SmartCampus')
      setTyping(false)
    }, 500)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div>
        <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
          <Link to="/espace-candidat" className="hover:underline">Espace candidat</Link> / Orientation IA
        </nav>
        <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy flex items-center gap-2.5">
          <IconBot size={28} className="text-navy" />
          <span>Assistant Virtuel d'Orientation IA (SA-5)</span>
        </h1>
        <p className="mt-1 text-xs text-muted">
          Posez vos questions à l'agent conversationnel pour vous guider vers la formation idéale selon votre profil et vos ambitions.
        </p>
      </div>

      {/* Interface de Chat */}
      <div className="card h-[600px] flex flex-col border-t-4 border-t-navy shadow-sm overflow-hidden bg-white">
        {/* Barre supérieure du chat */}
        <div className="flex items-center justify-between border-b border-line px-5 py-3 bg-canvas/60">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-white font-bold shadow-sm">
              <IconBot size={18} />
            </div>
            <div>
              <p className="font-bold text-xs text-navy">SmartCampus AI Advisor</p>
              <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                En ligne · Réponses instantanées
              </p>
            </div>
          </div>
          <span className="text-[11px] text-muted hidden sm:inline">
            Modèle d'orientation NAU 2027
          </span>
        </div>

        {/* Zone des messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-canvas/20">
          {conversation?.messages.map((m) => {
            const isUser = m.sender === 'user'
            return (
              <div
                key={m.id}
                className={`flex gap-3 max-w-2xl ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
              >
                {!isUser && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-white text-xs">
                    <IconBot size={14} />
                  </div>
                )}
                <div
                  className={`rounded-2xl p-4 text-xs leading-relaxed shadow-sm ${
                    isUser
                      ? 'bg-navy text-white rounded-br-none'
                      : 'bg-white border border-line text-ink rounded-bl-none'
                  }`}
                >
                  <p className="text-[10px] font-bold mb-1 opacity-75">{m.senderName}</p>
                  <div className="whitespace-pre-line">{m.text}</div>
                  <span className="mt-2 block text-right text-[9px] opacity-60">
                    {new Date(m.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            )
          })}

          {typing && (
            <div className="flex gap-3 max-w-sm">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-white text-xs">
                <IconBot size={14} />
              </div>
              <div className="rounded-2xl bg-white border border-line p-3 text-xs text-muted flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-navy/40 animate-bounce" />
                <span className="h-1.5 w-1.5 rounded-full bg-navy/40 animate-bounce [animation-delay:0.2s]" />
                <span className="h-1.5 w-1.5 rounded-full bg-navy/40 animate-bounce [animation-delay:0.4s]" />
                <span className="text-[10px] ml-1">L’assistant formule sa réponse...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions rapides cliquables */}
        <div className="border-t border-line/60 bg-white px-4 py-2 flex items-center gap-2 overflow-x-auto">
          <span className="text-[10px] font-bold text-muted shrink-0">Suggestions :</span>
          {PROMPT_SUGGESTIONS.map((sug) => (
            <button
              key={sug}
              onClick={() => handleSend(sug)}
              className="text-[11px] font-medium text-navy bg-navy-light/60 hover:bg-navy-light px-2.5 py-1 rounded-full whitespace-nowrap transition-colors"
            >
              {sug}
            </button>
          ))}
        </div>

        {/* Barre de saisie */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSend()
          }}
          className="flex items-center gap-3 border-t border-line bg-white p-4"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Posez votre question sur les formations, conditions ou débouchés..."
            className="input flex-1 text-xs"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="btn-primary text-xs py-2 px-5 font-bold shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Envoyer →
          </button>
        </form>
      </div>
    </div>
  )
}
