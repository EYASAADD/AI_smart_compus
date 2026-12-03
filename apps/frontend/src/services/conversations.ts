import { api } from './api'
import {
  getStoreConversations,
  getStoreConversationById,
  createStoreConversation,
  sendStoreMessage
} from './store'
import type { Conversation, ChatMessage } from '../types'

const CLE_CONVERSATION_VISITEUR = 'smartcampus_conversation_visiteur'

interface BackendMessage {
  id: string
  auteur: string
  contenu: string
  dateCreation: string
}

interface BackendConversation {
  id: string
  temporaire: boolean
  dateCreation: string
  messages: BackendMessage[]
}

interface BackendExchange {
  message: BackendMessage
  reponse: BackendMessage
}

function mapBackendMessage(m: BackendMessage, conversationId: string): ChatMessage {
  const isAssistant = m.auteur === 'ASSISTANT'
  return {
    id: m.id,
    conversationId,
    sender: isAssistant ? 'assistant' : 'user',
    senderName: isAssistant ? 'Assistant IA SmartCampus' : 'Moi',
    text: m.contenu,
    timestamp: m.dateCreation
  }
}

function mapBackendConversation(b: BackendConversation, storeConv?: Conversation): Conversation {
  return {
    id: b.id,
    userName: storeConv?.userName || 'Amira Ben Ali',
    sujet: storeConv?.sujet || 'Orientation & choix de parcours',
    type: storeConv?.type || 'ORIENTATION_IA',
    dateCreation: b.dateCreation,
    derniereActivite: b.messages?.[b.messages.length - 1]?.dateCreation || b.dateCreation,
    messages: b.messages.map((m) => mapBackendMessage(m, b.id))
  }
}

export async function getConversations(): Promise<Conversation[]> {
  try {
    const data = await api<BackendConversation[]>('/conversations')
    if (Array.isArray(data) && data.length > 0) {
      return data.map((b) => mapBackendConversation(b))
    }
    return getStoreConversations()
  } catch {
    return getStoreConversations()
  }
}

export async function getConversationById(id: string): Promise<Conversation | undefined> {
  try {
    const b = await api<BackendConversation>(`/conversations/${id}`)
    if (b) {
      return mapBackendConversation(b)
    }
    return getStoreConversationById(id)
  } catch {
    return getStoreConversationById(id)
  }
}

export async function createConversation(
  userName: string,
  sujet: string,
  type: 'ORIENTATION_IA' | 'SUPPORT_ADMISSIONS'
): Promise<Conversation> {
  try {
    const b = await api<BackendConversation>('/conversations', {
      method: 'POST'
    })
    // SA-29 : on retient la conversation du visiteur pour la rattacher à son compte plus tard
    if (b.temporaire) {
      try {
        localStorage.setItem(CLE_CONVERSATION_VISITEUR, b.id)
      } catch {
        /* stockage indisponible : le rattachement automatique ne sera pas possible */
      }
    }
    return {
      ...mapBackendConversation(b),
      userName,
      sujet,
      type
    }
  } catch (err) {
    console.warn('Backend createConversation error, creating in local store:', err)
    return createStoreConversation(userName, sujet, type)
  }
}

export async function sendMessage(
  conversationId: string,
  text: string,
  sender: 'user' | 'assistant' | 'admissions',
  senderName: string
): Promise<ChatMessage | undefined> {
  try {
    const ex = await api<BackendExchange>(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        contenu: text,
        text: text,
        sender: sender,
        senderName: senderName
      })
    })

    // Également sauvegarder les messages dans le store local pour persistance hors-ligne
    sendStoreMessage(conversationId, text, sender, senderName)
    if (ex?.reponse) {
      sendStoreMessage(conversationId, ex.reponse.contenu, 'assistant', 'Assistant IA SmartCampus')
      return mapBackendMessage(ex.reponse, conversationId)
    }
    return mapBackendMessage(ex.message, conversationId)
  } catch (err) {
    // SA-25 : conversation expirée (410) ou limite de messages atteinte (429) :
    // l'erreur est remontée pour que l'utilisateur voie le message du serveur.
    const status = (err as { status?: number }).status
    if (status === 410 || status === 429) throw err
    console.warn('Backend sendMessage error, using local assistant simulation:', err)
    return sendStoreMessage(conversationId, text, sender, senderName)
  }
}

/**
 * SA-29 : après connexion ou inscription d'un candidat, rattache à son compte
 * la conversation qu'il avait commencée en tant que visiteur. Sans effet s'il n'y en a pas.
 */
export async function rattacherConversationVisiteur(): Promise<void> {
  let id: string | null = null
  try {
    id = localStorage.getItem(CLE_CONVERSATION_VISITEUR)
  } catch {
    return
  }
  if (!id) return
  try {
    await api(`/conversations/${id}/rattacher`, { method: 'POST' })
  } catch (err) {
    // Conversation expirée, supprimée ou appartenant à un autre compte : rien à rattacher.
    console.warn('Rattachement de la conversation visiteur impossible :', err)
  } finally {
    try {
      localStorage.removeItem(CLE_CONVERSATION_VISITEUR)
    } catch {
      /* ignoré */
    }
  }
}
