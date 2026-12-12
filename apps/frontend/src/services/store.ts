import {
  INITIAL_FORMATIONS,
  INITIAL_APPLICATIONS,
  INITIAL_INTERVIEW_SLOTS,
  INITIAL_INTERVIEWS,
  INITIAL_USERS,
  INITIAL_CAMPAIGNS,
  INITIAL_CONVERSATIONS
} from './mockData'
import type {
  Formation,
  Application,
  InterviewSlot,
  Interview,
  User,
  Campaign,
  Conversation,
  ChatMessage
} from '../types'

const STORAGE_KEYS = {
  FORMATIONS: 'smartcampus_formations_v2',
  APPLICATIONS: 'smartcampus_applications_v2',
  SLOTS: 'smartcampus_slots_v2',
  INTERVIEWS: 'smartcampus_interviews_v2',
  USERS: 'smartcampus_users_v2',
  CAMPAIGNS: 'smartcampus_campaigns_v2',
  CONVERSATIONS: 'smartcampus_conversations_v2'
}

type Listener = () => void
const listeners = new Set<Listener>()

function emitChange() {
  listeners.forEach((fn) => fn())
}

export function subscribeToStore(fn: Listener): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

function getItem<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback))
      return fallback
    }
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function setItem<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    emitChange()
  } catch (e) {
    console.error('Storage write error', e)
  }
}

// ---------------- FORMATIONS ----------------
export function getStoreFormations(): Formation[] {
  return getItem<Formation[]>(STORAGE_KEYS.FORMATIONS, INITIAL_FORMATIONS)
}

export function getStoreFormationById(id: number): Formation | undefined {
  return getStoreFormations().find((f) => f.id === id)
}

export function updateStoreFormation(f: Formation): void {
  const list = getStoreFormations()
  const idx = list.findIndex((x) => x.id === f.id)
  if (idx >= 0) {
    list[idx] = f
    setItem(STORAGE_KEYS.FORMATIONS, list)
  }
}

// ---------------- APPLICATIONS ----------------
export function getStoreApplications(): Application[] {
  return getItem<Application[]>(STORAGE_KEYS.APPLICATIONS, INITIAL_APPLICATIONS)
}

export function getStoreApplicationById(id: string): Application | undefined {
  return getStoreApplications().find((a) => a.id === id)
}

export function createStoreApplication(app: Partial<Application> & { formationId: number }): Application {
  const list = getStoreApplications()
  const formation = getStoreFormationById(app.formationId)
  const count = list.length + 1
  const id = `SC-2027-${String(count).padStart(4, '0')}`
  const now = new Date().toISOString()

  const newApp: Application = {
    id,
    candidatNom: app.candidatNom || 'Candidat',
    candidatPrenom: app.candidatPrenom || 'Nouveau',
    candidatEmail: app.candidatEmail || '',
    candidatTelephone: app.candidatTelephone || '',
    formationTitre: formation?.titre || 'Formation IIT/ISB',
    institution: formation?.institution || 'IIT',
    statut: app.statut || 'BROUILLON',
    dateCreation: now,
    dateMiseAJour: now,
    consentementRgpd: !!app.consentementRgpd,
    dateConsentement: app.consentementRgpd ? now : undefined,
    scoreDossier: 75,
    documents: app.documents || [],
    ...app
  }

  list.unshift(newApp)
  setItem(STORAGE_KEYS.APPLICATIONS, list)
  return newApp
}

export function updateStoreApplication(id: string, patch: Partial<Application>): Application | undefined {
  const list = getStoreApplications()
  const idx = list.findIndex((a) => a.id === id)
  if (idx < 0) return undefined

  const updated: Application = {
    ...list[idx],
    ...patch,
    dateMiseAJour: new Date().toISOString()
  }
  list[idx] = updated
  setItem(STORAGE_KEYS.APPLICATIONS, list)
  return updated
}

// À AJOUTER dans src/services/store.ts, juste après la fonction updateStoreApplication
// (rien d'autre à modifier dans ce fichier)

// Met à jour la candidature si elle existe déjà, sinon l'ajoute (id venant du backend)
export function upsertStoreApplication(app: Application): Application {
  const list = getStoreApplications()
  const idx = list.findIndex((a) => a.id === app.id)
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...app, dateMiseAJour: new Date().toISOString() }
  } else {
    list.unshift(app)
  }
  setItem(STORAGE_KEYS.APPLICATIONS, list)
  return app
}

export function recordStoreConsent(id: string): Application | undefined {
  return updateStoreApplication(id, {
    consentementRgpd: true,
    dateConsentement: new Date().toISOString(),
    statut: 'SOUMISE'
  })
}

// ---------------- INTERVIEW SLOTS & INTERVIEWS ----------------
export function getStoreInterviewSlots(): InterviewSlot[] {
  return getItem<InterviewSlot[]>(STORAGE_KEYS.SLOTS, INITIAL_INTERVIEW_SLOTS)
}

export function selectStoreSlot(applicationId: string, slotId: string): Interview | undefined {
  const slots = getStoreInterviewSlots()
  const slotIdx = slots.findIndex((s) => s.id === slotId)
  if (slotIdx < 0) return undefined

  const slot = slots[slotIdx]
  slot.disponible = false
  setItem(STORAGE_KEYS.SLOTS, slots)

  const app = getStoreApplicationById(applicationId)
  const interviews = getItem<Interview[]>(STORAGE_KEYS.INTERVIEWS, INITIAL_INTERVIEWS)
  const interviewId = `int-${Date.now()}`

  const newInterview: Interview = {
    id: interviewId,
    applicationId,
    candidatNom: app ? `${app.candidatPrenom} ${app.candidatNom}` : 'Candidat',
    candidatEmail: app?.candidatEmail || '',
    formationTitre: app?.formationTitre || '',
    statut: 'PLANIFIE',
    slot,
    lienVisio: slot.mode === 'VISIOCONFERENCE' ? 'https://meet.google.com/smartcampus-ent' : undefined,
    salle: slot.lieu
  }

  interviews.push(newInterview)
  setItem(STORAGE_KEYS.INTERVIEWS, interviews)

  if (app) {
    updateStoreApplication(applicationId, {
      statut: 'ENTRETIEN_PLANIFIE',
      interviewId
    })
  }

  return newInterview
}

export function getStoreInterviews(): Interview[] {
  return getItem<Interview[]>(STORAGE_KEYS.INTERVIEWS, INITIAL_INTERVIEWS)
}

export function confirmStoreInterview(interviewId: string): Interview | undefined {
  const interviews = getStoreInterviews()
  const idx = interviews.findIndex((i) => i.id === interviewId)
  if (idx < 0) return undefined

  interviews[idx].statut = 'CONFIRME'
  setItem(STORAGE_KEYS.INTERVIEWS, interviews)
  return interviews[idx]
}

export function recordStoreInterviewDecision(
  interviewId: string,
  decision: 'FAVORABLE' | 'DEFAVORABLE' | 'EN_DELIBERATION',
  commentaires: string,
  evaluePar: string
): Interview | undefined {
  const interviews = getStoreInterviews()
  const idx = interviews.findIndex((i) => i.id === interviewId)
  if (idx < 0) return undefined

  interviews[idx] = {
    ...interviews[idx],
    statut: 'TERMINE',
    decision,
    commentaires,
    evaluePar
  }
  setItem(STORAGE_KEYS.INTERVIEWS, interviews)

  const interview = interviews[idx]
  if (interview.applicationId) {
    const finalStatut = decision === 'FAVORABLE' ? 'ACCEPTEE' : decision === 'DEFAVORABLE' ? 'REFUSEE' : 'EN_COURS'
    updateStoreApplication(interview.applicationId, {
      statut: finalStatut,
      decisionFinale: {
        decision: decision === 'FAVORABLE' ? 'ADMIS' : decision === 'DEFAVORABLE' ? 'REFUSE' : 'EN_DELIBERATION',
        date: new Date().toISOString(),
        auteur: evaluePar,
        motif: commentaires
      }
    })
  }

  return interviews[idx]
}

// ---------------- USERS ----------------
export function getStoreUsers(): User[] {
  return getItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS)
}

export function addStoreUser(user: Omit<User, 'id'>): User {
  const users = getStoreUsers()
  const newUser: User = {
    ...user,
    id: `usr-${Date.now()}`,
    actif: true,
    dateCreation: new Date().toISOString().split('T')[0]
  }
  users.push(newUser)
  setItem(STORAGE_KEYS.USERS, users)
  return newUser
}

export function updateStoreUser(id: string, patch: Partial<User>): User | undefined {
  const users = getStoreUsers()
  const idx = users.findIndex((u) => u.id === id)
  if (idx < 0) return undefined
  users[idx] = { ...users[idx], ...patch }
  setItem(STORAGE_KEYS.USERS, users)
  return users[idx]
}

export function deleteStoreUser(id: string): boolean {
  const users = getStoreUsers()
  const next = users.filter((u) => u.id !== id)
  if (next.length !== users.length) {
    setItem(STORAGE_KEYS.USERS, next)
    return true
  }
  return false
}

// ---------------- CONVERSATIONS ----------------
export function getStoreConversations(): Conversation[] {
  return getItem<Conversation[]>(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS)
}

export function getStoreConversationById(id: string): Conversation | undefined {
  return getStoreConversations().find((c) => c.id === id)
}

export function createStoreConversation(userName: string, sujet: string, type: 'ORIENTATION_IA' | 'SUPPORT_ADMISSIONS'): Conversation {
  const list = getStoreConversations()
  const id = `conv-${Date.now()}`
  const now = new Date().toISOString()

  const welcomeMsg: ChatMessage = {
    id: `msg-${Date.now()}`,
    conversationId: id,
    sender: type === 'ORIENTATION_IA' ? 'assistant' : 'admissions',
    senderName: type === 'ORIENTATION_IA' ? 'Assistant IA SmartCampus' : 'Équipe Admissions',
    text:
      type === 'ORIENTATION_IA'
        ? 'Bonjour ! Je suis votre conseiller d’orientation intelligent. Comment puis-je vous aider dans votre choix de formation à l’IIT ou à l’ISB ?'
        : 'Bonjour ! L’équipe des admissions est à votre écoute. Posez votre question, nous vous répondrons dans les plus brefs délais.',
    timestamp: now
  }

  const conv: Conversation = {
    id,
    userName,
    sujet,
    type,
    dateCreation: now,
    derniereActivite: now,
    messages: [welcomeMsg]
  }

  list.unshift(conv)
  setItem(STORAGE_KEYS.CONVERSATIONS, list)
  return conv
}

export function sendStoreMessage(conversationId: string, text: string, sender: 'user' | 'assistant' | 'admissions', senderName: string): ChatMessage | undefined {
  const list = getStoreConversations()
  const idx = list.findIndex((c) => c.id === conversationId)
  if (idx < 0) return undefined

  const now = new Date().toISOString()
  const newMsg: ChatMessage = {
    id: `msg-${Date.now()}`,
    conversationId,
    sender,
    senderName,
    text,
    timestamp: now
  }

  list[idx].messages.push(newMsg)
  list[idx].derniereActivite = now
  setItem(STORAGE_KEYS.CONVERSATIONS, list)
  return newMsg
}

// ---------------- CAMPAIGNS ----------------
export function getStoreCampaigns(): Campaign[] {
  return getItem<Campaign[]>(STORAGE_KEYS.CAMPAIGNS, INITIAL_CAMPAIGNS)
}

export function updateStoreCampaign(c: Campaign): void {
  const list = getStoreCampaigns()
  const idx = list.findIndex((x) => x.id === c.id)
  if (idx >= 0) {
    list[idx] = c
    setItem(STORAGE_KEYS.CAMPAIGNS, list)
  }
}
