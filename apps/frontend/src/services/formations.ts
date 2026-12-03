import { api } from './api'
import type { Formation, Institution } from '../types'

/**
 * Catalogue des formations.
 *
 * Décision d'équipe : le site affiche seulement ce que renvoie l'API (nom, établissement,
 * niveau, durée, modalité). Aucune donnée n'est inventée ni complétée côté navigateur :
 * conditions, frais, programme et débouchés sont donnés par l'assistant (RAG + LLM).
 * Si l'API est indisponible, la liste est vide : on n'affiche pas de données de démonstration.
 */
interface BackendFormation {
  id: number
  nom: string
  etablissement: string
  niveau: string | null
  duree: string | null
  modalite: string | null
  actif: boolean
}

function mapBackendFormation(b: BackendFormation): Formation {
  return {
    id: b.id,
    institution: b.etablissement as Institution,
    titre: b.nom,
    niveau: b.niveau ?? '',
    duree: b.duree ?? undefined,
    modalite: b.modalite ?? undefined
  }
}

export async function getFormations(): Promise<Formation[]> {
  try {
    const data = await api<BackendFormation[]>('/formations')
    return data.filter((b) => b.actif !== false).map(mapBackendFormation)
  } catch (err) {
    console.warn('Catalogue indisponible :', err)
    return []
  }
}

export async function getFormationById(id: number): Promise<Formation | undefined> {
  try {
    return mapBackendFormation(await api<BackendFormation>(`/formations/${id}`))
  } catch {
    return undefined
  }
}

export async function saveFormation(f: Formation): Promise<Formation> {
  await api<BackendFormation>(`/formations/${f.id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      nom: f.titre,
      etablissement: f.institution,
      niveau: f.niveau,
      duree: f.duree,
      modalite: f.modalite
    })
  })
  return f
}
