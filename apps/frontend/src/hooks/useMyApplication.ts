// À placer dans : src/hooks/useMyApplication.ts  (crée le dossier "hooks" s'il n'existe pas)
import { useEffect, useState } from 'react'
import { getUser } from '../services/auth'
import { getStoreApplications, subscribeToStore } from '../services/store'
import { getApplications } from '../services/applications'
import type { Application } from '../types'

/** Candidature du candidat connecté (null = aucun dossier). */
export function useMyApplication(enabled = true) {
  const [app, setApp] = useState<Application | null>(null)

  useEffect(() => {
    if (!enabled) return
    const email = () => getUser()?.email?.toLowerCase()

    const refresh = () => {
      const apps = getStoreApplications()
      setApp(apps.find((a) => a.candidatEmail?.toLowerCase() === email()) ?? null)
    }

    refresh()

    getApplications()
      .then((apps) => {
        const found = apps.find((a) => a.candidatEmail?.toLowerCase() === email()) ?? apps[0]
        setApp(found ?? null)
      })
      .catch(() => null)

    const unsub = subscribeToStore(refresh)
    window.addEventListener('auth_user_change', refresh)
    return () => {
      unsub()
      window.removeEventListener('auth_user_change', refresh)
    }
  }, [enabled])

  return { app }
}

/** L'entretien n'existe pour le candidat qu'une fois le dossier transmis. */
export function interviewVisible(app: Application | null): boolean {
  if (!app) return false
  return ['SOUMISE', 'EN_COURS', 'ENTRETIEN_PLANIFIE', 'ACCEPTEE', 'REFUSEE'].includes(app.statut)
}

/** Étape en cours dans le parcours : 0 Formation, 1 Dossier, 2 Entretien, 3 Décision. */
export function stageIndex(app: Application | null): number {
  if (!app) return 0
  switch (app.statut) {
    case 'BROUILLON':
    case 'INCOMPLET':
      return 1
    case 'SOUMISE':
    case 'EN_COURS':
    case 'ENTRETIEN_PLANIFIE':
      return 2
    case 'ACCEPTEE':
    case 'REFUSEE':
      return 3
    default:
      return 1
  }
}