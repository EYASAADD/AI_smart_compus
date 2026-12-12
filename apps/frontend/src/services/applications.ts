import { api } from './api'
import { getUser } from './auth'
import {
  getStoreApplications,
  getStoreApplicationById,
  createStoreApplication,
  updateStoreApplication,
  upsertStoreApplication,
  recordStoreConsent,
  getStoreFormationById
} from './store'
import type { Application, ApplicationStatus, Institution } from '../types'

interface BackendApplication {
  id: string
  formationId: number
  statut: string
  dateCreation: string
  nom: string | null
  prenom: string | null
  telephone: string | null
  niveauScolaire: string | null
  projetProfessionnel: string | null
  interviewId: string | null
}

// Candidatures du store local qui appartiennent à l'utilisateur connecté
function storeApplicationsOfCurrentUser(): Application[] {
  const email = getUser()?.email?.toLowerCase()
  if (!email) return []
  return getStoreApplications().filter((a) => a.candidatEmail?.toLowerCase() === email)
}

function mapBackendApplication(b: BackendApplication, existing?: Application): Application {
  const storeApp = existing || getStoreApplicationById(b.id)
  const formation = getStoreFormationById(b.formationId)
  const institution: Institution = (formation?.institution as Institution) || 'IIT'
  const currentUser: any = getUser()
  // L'e-mail sert à reconnaître le dossier du candidat connecté
  const email =
    storeApp?.candidatEmail ||
    (currentUser?.role === 'CANDIDAT' ? currentUser?.email : '') ||
    ''

  return {
    id: b.id,
    candidatId: storeApp?.candidatId,
    candidatNom: b.nom || storeApp?.candidatNom || 'Candidat',
    candidatPrenom: b.prenom || storeApp?.candidatPrenom || '',
    candidatEmail: email,
    candidatTelephone: b.telephone || storeApp?.candidatTelephone || '',
    dateNaissance: storeApp?.dateNaissance,
    nationalite: storeApp?.nationalite || 'Tunisienne',
    adresse: storeApp?.adresse,
    ville: storeApp?.ville || 'Sfax',
    pays: storeApp?.pays || 'Tunisie',
    dernierDiplome: b.niveauScolaire || storeApp?.dernierDiplome,
    etablissementOrigine: storeApp?.etablissementOrigine,
    moyenneDerniereAnnee: storeApp?.moyenneDerniereAnnee,
    formationId: b.formationId,
    formationTitre: formation?.titre || storeApp?.formationTitre || `Formation ${b.formationId}`,
    institution: institution,
    statut: (b.statut as ApplicationStatus) || storeApp?.statut || 'SOUMISE',
    dateCreation: b.dateCreation || storeApp?.dateCreation || new Date().toISOString(),
    dateMiseAJour: new Date().toISOString(),
    // Plus de faux documents : le backend n'a pas encore de route de documents
    documents: storeApp?.documents || [],
    // Plus de consentement automatique
    consentementRgpd: storeApp?.consentementRgpd ?? false,
    dateConsentement: storeApp?.dateConsentement,
    notesInternes: storeApp?.notesInternes || [],
    scoreDossier: storeApp?.scoreDossier ?? 0,
    decisionFinale: storeApp?.decisionFinale,
    interviewId: b.interviewId || storeApp?.interviewId
  }
}

export async function getApplications(): Promise<Application[]> {
  try {
    const data = await api<BackendApplication[]>('/applications')
    if (Array.isArray(data)) {
      // Liste vide = aucune candidature. Pas de repli sur les données fictives.
      return data.map((b) => {
        const app = mapBackendApplication(b)
        upsertStoreApplication(app)
        return app
      })
    }
    return []
  } catch (err) {
    console.warn('Backend getApplications error, using local store:', err)
    // En cas de panne du backend : uniquement les dossiers de l'utilisateur connecté
    return storeApplicationsOfCurrentUser()
  }
}

export async function getApplicationById(id: string): Promise<Application | undefined> {
  try {
    const b = await api<BackendApplication>(`/applications/${id}`)
    if (b) {
      const app = mapBackendApplication(b)
      upsertStoreApplication(app)
      return app
    }
    return getStoreApplicationById(id)
  } catch {
    return getStoreApplicationById(id)
  }
}

export async function createApplication(data: Partial<Application> & { formationId: number }): Promise<Application> {
  try {
    const res = await api<BackendApplication>('/applications', {
      method: 'POST',
      body: JSON.stringify({
        formationId: data.formationId,
        nom: data.candidatNom,
        prenom: data.candidatPrenom,
        telephone: data.candidatTelephone,
        niveauScolaire: data.dernierDiplome,
        projetProfessionnel: data.notesInternes?.[0]?.texte || ''
      })
    })
    const app = mapBackendApplication(res, data as Application)
    upsertStoreApplication(app)
    return app
  } catch (err) {
    console.warn('Backend createApplication error, fallback to local store:', err)
    return createStoreApplication(data)
  }
}

export async function patchApplication(id: string, patch: Partial<Application>): Promise<Application | undefined> {
  try {
    const res = await api<BackendApplication>(`/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        formationId: patch.formationId,
        nom: patch.candidatNom,
        prenom: patch.candidatPrenom,
        telephone: patch.candidatTelephone,
        niveauScolaire: patch.dernierDiplome
      })
    })
    const updated = mapBackendApplication(res)
    upsertStoreApplication({ ...updated, ...patch })
    return updated
  } catch (err) {
    console.warn('Backend patchApplication error, updating local store:', err)
    return updateStoreApplication(id, patch)
  }
}

export async function submitApplicationConsent(id: string): Promise<Application | undefined> {
  try {
    await api(`/applications/${id}/consent`, {
      method: 'POST',
      body: JSON.stringify({ accepte: true })
    })
  } catch (err) {
    console.warn('Backend consent error, recording in local store:', err)
  }
  return recordStoreConsent(id)
}

export async function addApplicationNote(id: string, auteur: string, texte: string): Promise<Application | undefined> {
  const app = getStoreApplicationById(id)
  if (!app) return undefined
  const notes = app.notesInternes ? [...app.notesInternes] : []
  notes.unshift({
    auteur,
    date: new Date().toISOString(),
    texte
  })
  return updateStoreApplication(id, { notesInternes: notes })
}