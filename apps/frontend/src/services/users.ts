import { api } from './api'
import { getStoreUsers, addStoreUser, updateStoreUser, deleteStoreUser } from './store'
import type { User, Role, Institution } from '../types'

interface BackendUserOut {
  id: string
  email: string
  role: string
  etablissement: string | null
}

function mapBackendUser(b: BackendUserOut, storeUser?: User): User {
  const namePart = b.email.split('@')[0]
  const capitalized = namePart.charAt(0).toUpperCase() + namePart.slice(1)

  return {
    id: b.id,
    email: b.email,
    nom: storeUser?.nom || '',
    prenom: storeUser?.prenom || capitalized,
    role: b.role as Role,
    institution: (b.etablissement as Institution) || storeUser?.institution || 'TOUTES',
    actif: storeUser?.actif ?? true,
    dateCreation: storeUser?.dateCreation || '2026-11-10'
  }
}

export async function getUsers(): Promise<User[]> {
  try {
    const data = await api<BackendUserOut[]>('/users')
    if (Array.isArray(data) && data.length > 0) {
      const storeUsers = getStoreUsers()
      return data.map((b) => {
        const found = storeUsers.find((u) => u.id === b.id || u.email.toLowerCase() === b.email.toLowerCase())
        return mapBackendUser(b, found)
      })
    }
    return getStoreUsers()
  } catch (err) {
    console.warn('Backend getUsers error, using local store:', err)
    return getStoreUsers()
  }
}

export async function createUser(user: Omit<User, 'id'>): Promise<User> {
  try {
    const created = await api<BackendUserOut>('/users', {
      method: 'POST',
      body: JSON.stringify({
        email: user.email,
        password: 'Password123!',
        role: user.role,
        etablissement: user.institution === 'TOUTES' ? null : user.institution
      })
    })
    const u: User = {
      ...user,
      id: created.id
    }
    addStoreUser(u)
    return u
  } catch (err) {
    console.warn('Backend createUser error, adding to local store:', err)
    return addStoreUser(user)
  }
}

export async function patchUser(id: string, patch: Partial<User>): Promise<User | undefined> {
  try {
    await api<BackendUserOut>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        role: patch.role,
        etablissement: patch.institution === 'TOUTES' ? null : patch.institution,
        actif: patch.actif
      })
    })
  } catch (err) {
    console.warn('Backend patchUser error, updating local store:', err)
  }
  return updateStoreUser(id, patch)
}

export async function removeUser(id: string): Promise<boolean> {
  try {
    await api(`/users/${id}`, { method: 'DELETE' })
  } catch (err) {
    console.warn('Backend removeUser error, deleting from local store:', err)
  }
  return deleteStoreUser(id)
}
