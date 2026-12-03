import React, { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { getUser } from '../../services/auth'
import {
  getStoreConversations,
  sendStoreMessage,
  subscribeToStore
} from '../../services/store'
import type { Conversation } from '../../types'
import { IconMessage } from '../../components/ui/Icons'

export default function AdmissionsMessaging() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConvId, setActiveConvId] = useState<string>('')
  const [inputText, setInputText] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const refresh = () => {
      const convs = getStoreConversations()
      setConversations(convs)
      if (!activeConvId && convs.length) {
        setActiveConvId(convs[0].id)
      }
    }
    refresh()
    const unsub = subscribeToStore(refresh)
    return () => unsub()
  }, [])

  const activeConv = conversations.find((c) => c.id === activeConvId) || conversations[0]

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeConv?.messages])

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputText.trim() || !activeConv) return

    const u = getUser()
    const senderName = u ? `${u.prenom} ${u.nom}` : 'Service Admissions'

    sendStoreMessage(activeConv.id, inputText.trim(), 'admissions', senderName)
    setInputText('')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div>
        <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
          <Link to="/service-admissions" className="hover:underline">Admissions</Link> / Messagerie
        </nav>
        <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy flex items-center gap-2">
          <IconMessage size={28} className="text-navy" />
          <span>Messagerie & Support Candidats</span>
        </h1>
        <p className="mt-1 text-xs text-muted">
          Répondez aux questions des candidats concernant leurs candidatures, documents et entretiens.
        </p>
      </div>

      {/* Interface Messagerie Split */}
      <div className="card h-[600px] grid grid-cols-1 md:grid-cols-[280px_1fr] border-t-4 border-t-navy overflow-hidden">
        {/* Liste des discussions */}
        <div className="border-r border-line bg-canvas/30 flex flex-col">
          <div className="p-3.5 border-b border-line bg-white">
            <h2 className="text-xs font-bold text-navy uppercase tracking-wider">
              Discussions en cours ({conversations.length})
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-line">
            {conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveConvId(c.id)}
                className={`w-full p-3.5 text-left text-xs transition-colors ${
                  activeConv?.id === c.id ? 'bg-navy-light/70 font-semibold border-l-4 border-navy' : 'hover:bg-canvas'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-bold text-navy truncate">{c.userName}</p>
                  <span className="text-[10px] text-muted">
                    {c.type === 'ORIENTATION_IA' ? 'Orientation' : 'Support'}
                  </span>
                </div>
                <p className="text-[11px] text-muted truncate mt-0.5">{c.sujet}</p>
                <p className="text-[10px] text-muted/80 mt-1">
                  {c.messages.length} message{c.messages.length > 1 ? 's' : ''}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Fenêtre de discussion active */}
        <div className="flex flex-col bg-white">
          {activeConv ? (
            <>
              {/* Header discussion */}
              <div className="p-4 border-b border-line flex items-center justify-between bg-canvas/40">
                <div>
                  <h3 className="font-bold text-sm text-navy">{activeConv.userName}</h3>
                  <p className="text-xs text-muted">{activeConv.sujet}</p>
                </div>
                <span className="pill text-[10px] bg-navy-light text-navy font-semibold">
                  {activeConv.type === 'ORIENTATION_IA' ? 'Orientation IA' : 'Support Admissions'}
                </span>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-canvas/20">
                {activeConv.messages.map((m) => {
                  const isAdmissions = m.sender === 'admissions'
                  return (
                    <div
                      key={m.id}
                      className={`flex gap-3 max-w-2xl ${isAdmissions ? 'ml-auto flex-row-reverse' : ''}`}
                    >
                      <div
                        className={`rounded-2xl p-4 text-xs leading-relaxed shadow-sm ${
                          isAdmissions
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
                  placeholder="Répondre au candidat au nom du service des admissions..."
                  className="input flex-1 text-xs"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="btn-primary text-xs py-2 px-5 font-bold shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Répondre →
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted text-xs">
              Sélectionnez une discussion à gauche.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
