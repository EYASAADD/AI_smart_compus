import { api } from './api'
import {
  getStoreInterviewSlots,
  selectStoreSlot,
  confirmStoreInterview,
  recordStoreInterviewDecision,
  getStoreInterviews,
  getStoreApplicationById
} from './store'
import type { Interview, InterviewSlot } from '../types'

interface BackendSlot {
  id: number
  debut: string
  fin: string
}

interface BackendSlotsOut {
  interviewId: string
  statut: string
  creneauChoisi: string | null
  slots: BackendSlot[]
}

interface BackendInterviewOut {
  id: string
  applicationId: string
  statut: string
  creneauChoisi: string | null
  decision: string | null
}

function mapBackendStatus(statut: string): 'EN_ATTENTE_CRENEAU' | 'PLANIFIE' | 'CONFIRME' | 'TERMINE' | 'ANNULE' {
  switch (statut) {
    case 'CRENEAUX_PROPOSES':
      return 'EN_ATTENTE_CRENEAU'
    case 'CRENEAU_CHOISI':
      return 'PLANIFIE'
    case 'CONFIRME':
      return 'CONFIRME'
    case 'DECIDE':
      return 'TERMINE'
    default:
      return (statut as any) || 'PLANIFIE'
  }
}

function mapBackendDecision(decision: string | null): 'FAVORABLE' | 'DEFAVORABLE' | 'EN_DELIBERATION' | undefined {
  if (!decision) return undefined
  if (decision === 'ACCEPTEE' || decision === 'FAVORABLE') return 'FAVORABLE'
  if (decision === 'REFUSEE' || decision === 'DEFAVORABLE') return 'DEFAVORABLE'
  return 'EN_DELIBERATION'
}

function mapBackendInterview(b: BackendInterviewOut, storeExisting?: Interview): Interview {
  const existing = storeExisting || getStoreInterviews().find((i) => i.id === b.id || i.applicationId === b.applicationId)
  const app = getStoreApplicationById(b.applicationId)

  let slot = existing?.slot
  if (b.creneauChoisi) {
    const d = new Date(b.creneauChoisi)
    const dateStr = d.toISOString().split('T')[0]
    const hours = String(d.getHours()).padStart(2, '0')
    const mins = String(d.getMinutes()).padStart(2, '0')
    slot = {
      id: slot?.id || 'slot-backend',
      date: dateStr,
      heureDebut: `${hours}:${mins}`,
      heureFin: `${hours}:${String(Number(mins) + 30).padStart(2, '0')}`,
      intervenant: slot?.intervenant || 'Commission Pédagogique IIT / ISB',
      disponible: false,
      mode: 'VISIOCONFERENCE',
      lieu: 'Campus IIT Technopole - Visio Teams'
    }
  }

  return {
    id: b.id,
    applicationId: b.applicationId,
    candidatNom: (app ? `${app.candidatPrenom} ${app.candidatNom}` : '') || existing?.candidatNom || 'Amira Ben Ali',
    candidatEmail: app?.candidatEmail || existing?.candidatEmail || 'amira.benali@exemple.com',
    formationTitre: app?.formationTitre || existing?.formationTitre || 'Cycle ingénieur en informatique',
    slot,
    statut: mapBackendStatus(b.statut),
    lienVisio: existing?.lienVisio || 'https://meet.google.com/smartcampus-ent',
    salle: existing?.salle || 'Salle B12 - Technopole',
    decision: mapBackendDecision(b.decision) || existing?.decision,
    commentaires: existing?.commentaires,
    evaluePar: existing?.evaluePar
  }
}

export async function getInterviewSlots(interviewOrAppId?: string): Promise<InterviewSlot[]> {
  if (!interviewOrAppId) return getStoreInterviewSlots()
  try {
    const data = await api<BackendSlotsOut>(`/interviews/${interviewOrAppId}/slots`)
    if (data?.slots && data.slots.length > 0) {
      return data.slots.map((s) => {
        const d = new Date(s.debut)
        const dFin = new Date(s.fin)
        return {
          id: String(s.id),
          date: d.toISOString().split('T')[0],
          heureDebut: d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
          heureFin: dFin.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
          intervenant: 'Commission des admissions',
          disponible: true,
          mode: 'VISIOCONFERENCE' as const,
          lieu: 'Campus IIT / ISB (Lien visio)'
        }
      })
    }
    return getStoreInterviewSlots()
  } catch {
    return getStoreInterviewSlots()
  }
}

export async function selectInterviewSlot(interviewId: string, slotId: string): Promise<Interview | undefined> {
  try {
    const res = await api<BackendInterviewOut>(`/interviews/${interviewId}/slot-selection`, {
      method: 'POST',
      body: JSON.stringify({ slotId: isNaN(Number(slotId)) ? slotId : Number(slotId) })
    })
    const mapped = mapBackendInterview(res)
    // Synchroniser avec le store
    selectStoreSlot(mapped.applicationId, slotId)
    return mapped
  } catch (err) {
    console.warn('Backend selectInterviewSlot error, updating store:', err)
    return selectStoreSlot(interviewId, slotId)
  }
}

export async function confirmInterview(interviewId: string): Promise<Interview | undefined> {
  try {
    const res = await api<BackendInterviewOut>(`/interviews/${interviewId}/confirm`, {
      method: 'POST'
    })
    const mapped = mapBackendInterview(res)
    confirmStoreInterview(interviewId)
    return mapped
  } catch (err) {
    console.warn('Backend confirmInterview error, updating store:', err)
    return confirmStoreInterview(interviewId)
  }
}

export async function recordInterviewDecision(
  interviewId: string,
  decision: 'FAVORABLE' | 'DEFAVORABLE' | 'EN_DELIBERATION',
  commentaires: string,
  evaluePar: string
): Promise<Interview | undefined> {
  try {
    const backendDecision = decision === 'FAVORABLE' ? 'ACCEPTEE' : decision === 'DEFAVORABLE' ? 'REFUSEE' : 'COMPLEMENT_DEMANDE'
    const res = await api<BackendInterviewOut>(`/interviews/${interviewId}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision: backendDecision })
    })
    const mapped = mapBackendInterview(res)
    recordStoreInterviewDecision(interviewId, decision, commentaires, evaluePar)
    return mapped
  } catch (err) {
    console.warn('Backend recordInterviewDecision error, updating store:', err)
    return recordStoreInterviewDecision(interviewId, decision, commentaires, evaluePar)
  }
}

export async function getAllInterviews(): Promise<Interview[]> {
  try {
    const data = await api<BackendInterviewOut[]>('/interviews')
    if (Array.isArray(data) && data.length > 0) {
      return data.map((b) => mapBackendInterview(b))
    }
    return getStoreInterviews()
  } catch {
    return getStoreInterviews()
  }
}
