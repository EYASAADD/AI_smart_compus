
import { api } from './api'
import { rattacherConversationVisiteur } from './conversations'
import type { AuthResponse, Role } from '../types'

export type Space = 'candidat' | 'admissions' | 'admin'

export const HOME: Record<Space, string> = {
  candidat: '/espace-candidat',
  admissions: '/service-admissions',
  admin: '/administration'
}

export interface StoredUser {
  id?: string
  prenom: string
  nom: string
  email: string
  role: Role
  etablissement?: string | null
}

export const ROLE_SPACES: Record<Role, Space> = {
  CANDIDAT: 'candidat',
  RESPONSABLE_ACADEMIQUE: 'admissions',
  RESPONSABLE_ENTRETIEN: 'admissions',
  DIRECTION: 'admissions',
  ADMINISTRATEUR: 'admin'
}

export const ROLE_LABELS: Record<Role, string> = {
  CANDIDAT: 'Candidat',
  RESPONSABLE_ACADEMIQUE: 'Responsable académique',
  RESPONSABLE_ENTRETIEN: 'Responsable entretien',
  DIRECTION: 'Direction générale',
  ADMINISTRATEUR: 'Administrateur'
}

// Vérification des rôles autorisés
const isValidRole = (role: unknown): role is Role => {
  return (
    typeof role === 'string' &&
    Object.prototype.hasOwnProperty.call(ROLE_SPACES, role)
  )
}

// Récupérer l'utilisateur connecté
export const getUser = (): StoredUser | null => {
  try {
    const raw = localStorage.getItem('user')

    if (!raw) return null

    const user = JSON.parse(raw)

    if (
      !user ||
      typeof user.email !== 'string' ||
      !isValidRole(user.role)
    ) {
      return null
    }

    return user as StoredUser
  } catch {
    return null
  }
}

// Enregistrer l'utilisateur connecté
export const saveUser = (user: StoredUser) => {
  localStorage.setItem('user', JSON.stringify(user))
  window.dispatchEvent(new Event('auth_user_change'))
}

// Récupérer le rôle courant
export const getCurrentRole = (): Role => {
  return getUser()?.role ?? 'CANDIDAT'
}

// Récupérer l'espace correspondant au rôle réel
export const getCurrentSpace = (): Space => {
  const user = getUser()

  if (!user) return 'candidat'

  return ROLE_SPACES[user.role]
}

// Inscription d'un candidat
export async function register(body: {
  prenom: string
  nom: string
  email: string
  password: string
}) {
  // Création du compte sur le backend
  await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: body.email,
      password: body.password
    })
  })

  // Connexion pour récupérer le JWT
  const response = await api<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: body.email,
      password: body.password
    })
  })

  const token = response.accessToken || response.token
  const user = response.user

  if (!token || !user || !isValidRole(user.role)) {
    throw new Error(
      "Le compte a été créé, mais la connexion automatique a échoué. Veuillez vous connecter."
    )
  }

  if (user.role !== 'CANDIDAT') {
    throw new Error("Le rôle retourné pour ce compte n'est pas candidat.")
  }

  const storedUser: StoredUser = {
    id: user.id,
    prenom: user.prenom || body.prenom,
    nom: user.nom || body.nom,
    email: user.email,
    role: user.role,
    etablissement: user.etablissement
  }

  localStorage.setItem('token', token)
  saveUser(storedUser)
  localStorage.setItem('space', ROLE_SPACES[storedUser.role])

  // SA-29 : la conversation commencée en tant que visiteur rejoint le nouveau compte
  await rattacherConversationVisiteur()
}

// Connexion
export async function login(
  body: { email: string; password: string },
  selectedSpace: Space
) {
  // Appel réel au backend
  const response = await api<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: body.email,
      password: body.password
    })
  })

  const token = response.accessToken || response.token
  const user = response.user

  // Vérifier la réponse du backend
  if (!token || !user) {
    throw new Error("Réponse de connexion invalide.")
  }

  // Vérifier le rôle retourné par le serveur
  if (!isValidRole(user.role)) {
    throw new Error("Le rôle de cet utilisateur est invalide.")
  }

  // Déterminer l'espace à partir du rôle réel
  const userSpace = ROLE_SPACES[user.role]

  // Vérifier que l'utilisateur a choisi le bon espace
  if (userSpace !== selectedSpace) {
    throw new Error(
      "Vous n'avez pas accès à cet espace. Veuillez sélectionner votre espace de connexion correct."
    )
  }

  const storedUser: StoredUser = {
    id: user.id,
    prenom: user.prenom || user.email.split('@')[0],
    nom: user.nom || '',
    email: user.email,
    role: user.role,
    etablissement: user.etablissement
  }

  // Enregistrer uniquement après validation
  localStorage.setItem('token', token)
  saveUser(storedUser)
  localStorage.setItem('space', userSpace)

  // SA-29 : récupérer la conversation commencée avant la connexion
  if (user.role === 'CANDIDAT') await rattacherConversationVisiteur()
}

// Déconnexion
export const logout = async () => {
  try {
    await api('/auth/logout', {
      method: 'POST'
    })
  } catch {
    // La déconnexion locale doit fonctionner même si le backend est indisponible
  } finally {
    localStorage.removeItem('token')
    localStorage.removeItem('space')
    localStorage.removeItem('user')

    window.dispatchEvent(new Event('auth_user_change'))
  }
}
