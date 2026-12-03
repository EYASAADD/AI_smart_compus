import React, { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { getUser } from '../../services/auth'
import {
  getStoreConversations,
  sendStoreMessage,
  createStoreConversation,
  subscribeToStore
} from '../../services/store'
import type { Conversation } from '../../types'
import { IconMessage } from '../../components/ui/Icons'

export default function CandidateMessaging() {
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [inputText, setInputText] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const refresh = () => {
      const u = getUser()
      const convs = getStoreConversations()
      let suppConv = convs.find((c) => c.type === 'SUPPORT_ADMISSIONS')
      if (!suppConv) {
        suppConv = createStoreConversation(
          u ? `${u.prenom} ${u.nom}` : 'Candidat',
          'Support Admissions',
          'SUPPORT_ADMISSIONS'
        )
      }
      setConversation(suppConv)
    }

    refresh()
    const unsub = subscribeToStore(refresh)
    return () => unsub()
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation?.messages])

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputText.trim() || !conversation) return

    const u = getUser()
    const senderName = u ? `${u.prenom} ${u.nom}` : 'Candidat'

    sendStoreMessage(conversation.id, inputText.trim(), 'user', senderName)
    setInputText('')

    // Auto simulated reply from Admissions office after 1.5s if not present
    setTimeout(() => {
      sendStoreMessage(
        conversation.id,
        "Merci pour votre message. Un conseiller des admissions étudie votre dossier et vous apportera une réponse sous peu.",
        'admissions',
        'Service des Admissions'
      )
    }, 1500)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div>
        <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
          <Link to="/espace-candidat" className="hover:underline">Espace candidat</Link> / Messagerie
        </nav>
        <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy flex items-center gap-2">
          <IconMessage size={28} className="text-navy" />
          <span>Messagerie avec le Service des Admissions</span>
        </h1>
        <p className="mt-1 text-xs text-muted">
          Échangez directement avec les gestionnaires de scolarité pour toute question relative à vos justificatifs, équivalences ou rendez-vous.
        </p>
      </div>

      {/* Chat Box */}
      <div className="card h-[550px] flex flex-col border-t-4 border-t-gold shadow-sm overflow-hidden bg-white">
        <div className="flex items-center justify-between border-b border-line px-5 py-3 bg-canvas/60">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-white font-bold text-xs">
              SA
            </div>
            <div>
              <p className="font-bold text-xs text-navy">Service Admissions NAU (IIT / ISB)</p>
              <p className="text-[10px] text-muted">Réponse sous 24h ouvrées</p>
            </div>
          </div>
          <span className="pill bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
            Guichet Ouvert
          </span>
        </div>

        {/* Message history */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-canvas/20">
          {conversation?.messages.map((m) => {
            const isUser = m.sender === 'user'
            return (
              <div
                key={m.id}
                className={`flex gap-3 max-w-2xl ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
              >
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
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="flex items-center gap-3 border-t border-line bg-white p-4">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Écrivez votre message à destination de l'équipe des admissions..."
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
