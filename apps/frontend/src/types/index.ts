export type Institution = 'IIT' | 'ISB'
export type Role = 'CANDIDAT' | 'RESPONSABLE_ACADEMIQUE' | 'RESPONSABLE_ENTRETIEN' | 'DIRECTION' | 'ADMINISTRATEUR'
export type Domain = 'Informatique & digital' | 'Ingénierie' | 'Gestion & management'
export type DiplomaLevel = 'Licence' | 'Cycle ingénieur' | 'Master'
export type Tone = 'blue' | 'green' | 'orange' | 'gray'

export interface FormationConditions {
  prerequis: string[]
  diplomesRequis: string[]
  piecesRequises: string[]
  processus: string[]
}

export interface FormationTarifs {
  fraisInscription: number
  fraisScolariteAnnuel: number
  devise: string
  modalitesPaiement: string[]
  boursesDisponibles: string[]
}

/**
 * Formation du catalogue.
 * Décision d'équipe : le site n'affiche que nom (titre), établissement (institution),
 * niveau, durée et modalité, tels que renvoyés par l'API. Tout le reste (conditions, frais,
 * programme, débouchés...) est donné par l'assistant (RAG + LLM).
 * Les champs facultatifs ci-dessous ne servent plus qu'aux données de démonstration locales.
 */
export interface Formation {
  id: number
  institution: Institution
  titre: string
  niveau: string // ex: "Licence", "Cycle ingénieur"
  duree?: string // ex: "3 ans"
  modalite?: string // ex: "Présentiel, temps plein"
  diplome?: DiplomaLevel
  domaine?: Domain
  description?: string
  descriptionDetaillee?: string
  dureeAns?: number
  placesDisponibles?: number
  debouches?: string[]
  programme?: { semestre: string; modules: string[] }[]
  conditions?: FormationConditions
  tarifs?: FormationTarifs
}

export interface User {
  id: string
  email: string
  nom: string
  prenom: string
  role: Role
  institution?: Institution | 'TOUTES'
  actif: boolean
  dateCreation?: string
}

export interface AuthResponse {
  accessToken?: string
  token?: string
  tokenType?: string
  user: {
    id: string
    email: string
    role: Role
    etablissement?: Institution | null
    nom?: string
    prenom?: string
  }
}

export interface ApiError {
  code: string
  message: string
}

export type ApplicationStatus =
  | 'BROUILLON'
  | 'SOUMISE'
  | 'EN_COURS'
  | 'ENTRETIEN_PLANIFIE'
  | 'ACCEPTEE'
  | 'REFUSEE'
  | 'INCOMPLET'

export interface ApplicationDocument {
  id: string
  nom: string
  type: string
  taille: string
  dateUpload: string
  statut: 'VALIDE' | 'EN_ATTENTE' | 'REJETE'
  url?: string
}

export interface Application {
  id: string
  candidatId?: string
  candidatNom: string
  candidatPrenom: string
  candidatEmail: string
  candidatTelephone: string
  dateNaissance?: string
  nationalite?: string
  adresse?: string
  ville?: string
  pays?: string
  dernierDiplome?: string
  etablissementOrigine?: string
  moyenneDerniereAnnee?: number
  formationId: number
  formationTitre?: string
  institution: Institution
  statut: ApplicationStatus
  dateCreation: string
  dateMiseAJour: string
  documents: ApplicationDocument[]
  consentementRgpd: boolean
  dateConsentement?: string
  notesInternes?: { auteur: string; date: string; texte: string }[]
  scoreDossier?: number
  decisionFinale?: { decision: string; date: string; auteur: string; motif?: string }
  interviewId?: string
}

export interface InterviewSlot {
  id: string
  date: string
  heureDebut: string
  heureFin: string
  intervenant: string
  disponible: boolean
  mode: 'VISIOCONFERENCE' | 'PRESENTIEL'
  lieu?: string
}

export interface Interview {
  id: string
  applicationId: string
  candidatNom: string
  candidatEmail: string
  formationTitre: string
  slot?: InterviewSlot
  statut: 'EN_ATTENTE_CRENEAU' | 'PLANIFIE' | 'CONFIRME' | 'TERMINE' | 'ANNULE'
  lienVisio?: string
  salle?: string
  decision?: 'FAVORABLE' | 'DEFAVORABLE' | 'EN_DELIBERATION'
  commentaires?: string
  evaluePar?: string
}

export interface ChatMessage {
  id: string
  conversationId: string
  sender: 'user' | 'assistant' | 'admissions'
  senderName: string
  text: string
  timestamp: string
}

export interface Conversation {
  id: string
  userId?: string
  userName: string
  sujet: string
  type: 'ORIENTATION_IA' | 'SUPPORT_ADMISSIONS'
  dateCreation: string
  derniereActivite: string
  messages: ChatMessage[]
}

export interface Campaign {
  id: string
  nom: string
  anneeUniversitaire: string
  dateOuverture: string
  dateCloture: string
  statut: 'OUVERTE' | 'A_VENIR' | 'CLOTUREE'
  candidaturesCount: number
}
