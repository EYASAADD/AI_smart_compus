export type Tone = 'blue' | 'green' | 'orange' | 'gray'

export const CANDIDATURES = [
  { id: 'SC-2027-0165', nom: 'Youssef Trabelsi', formation: 'Cycle ingénieur informatique', etab: 'IIT', date: '12 mai 2027', statut: 'À étudier', tone: 'blue' as Tone },
  { id: 'SC-2027-0129', nom: 'Lina Mansour', formation: 'Licence en sciences de gestion', etab: 'ISB', date: '12 mai 2027', statut: 'À étudier', tone: 'blue' as Tone },
  { id: 'SC-2027-0144', nom: 'Adam Ben Salem', formation: 'Licence en informatique', etab: 'IIT', date: '11 mai 2027', statut: 'Incomplet', tone: 'orange' as Tone },
  { id: 'SC-2027-0093', nom: 'Nour Gharbi', formation: 'Master en business analytics', etab: 'ISB', date: '11 mai 2027', statut: 'Admis', tone: 'green' as Tone },
  { id: 'SC-2027-0102', nom: 'Salma Jaziri', formation: 'Cycle ingénieur génie industriel', etab: 'IIT', date: '10 mai 2027', statut: 'À étudier', tone: 'blue' as Tone },
  { id: 'SC-2027-0181', nom: 'Omar Chaabane', formation: 'Master en finance', etab: 'ISB', date: '10 mai 2027', statut: 'Incomplet', tone: 'orange' as Tone },
]

export const DOCUMENTS = [
  { nom: "Pièce d'identité", info: 'PDF · 1,2 Mo', ok: true },
  { nom: 'Relevés de notes', info: 'PDF · 2,4 Mo', ok: true },
  { nom: "Photo d'identité", info: 'JPG · 0,8 Mo', ok: true },
  { nom: 'Dernier diplôme', info: 'Document requis', ok: false },
]

export const WEEKS = [['2 avr.', 15], ['14 avr.', 27], ['21 avr.', 34], ['28 avr.', 42], ['5 mai', 56], ['12 mai', 71]] as [string, number][]

export const USERS = [
  { nom: 'Karim Trabelsi', role: 'Administrateur', perimetre: 'IIT & ISB', acces: 'Configuration globale' },
  { nom: 'Sarra Mansour', role: 'Admissions', perimetre: 'IIT & ISB', acces: 'Étude des dossiers' },
  { nom: 'Amira Ben Ali', role: 'Candidat', perimetre: 'Dossier personnel', acces: 'Candidature en cours' },
]
