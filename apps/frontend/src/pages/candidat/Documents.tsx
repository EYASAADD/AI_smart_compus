import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import { getUser } from '../../services/auth'
import { getStoreApplications, updateStoreApplication, subscribeToStore } from '../../services/store'
import { getApplications } from '../../services/applications'
import type { ApplicationDocument, Application } from '../../types'
import { useToast } from '../../components/ui/Toast'
import { IconDocument, IconUpload, IconTrash, IconDownload } from '../../components/ui/Icons'

const REQUIRED_DOCS = [
  { nom: 'Pièce d’identité officielle', desc: 'Carte d’identité nationale (CIN) ou Passeport en cours de validité' },
  { nom: 'Relevés de notes officiels', desc: 'Relevés des deux dernières années scolaires ou universitaires avec tampons' },
  { nom: 'Dernier diplôme obtenu', desc: 'Copie certifiée conforme du Baccalauréat, Licence ou diplôme équivalent' },
  { nom: 'Photo d’identité récente', desc: 'Photo format identité de face sur fond neutre' },
  { nom: 'Curriculum Vitae (CV)', desc: 'Parcours scolaire, stages et activités parascolaires à jour' }
]

export default function DocumentsPage() {
  const { showToast } = useToast()
  const [app, setApp] = useState<Application | null>(null)
  const [docs, setDocs] = useState<ApplicationDocument[]>([])

  useEffect(() => {
    const emailCourant = () => getUser()?.email?.toLowerCase()

    const applyFound = (found?: Application | null) => {
      setApp(found ?? null)
      setDocs(found?.documents || [])
    }

    const refresh = () => {
      // Aucun repli sur apps[0] : sans correspondance, pas de dossier ni de documents
      const found = getStoreApplications().find(
        (a) => a.candidatEmail?.toLowerCase() === emailCourant()
      )
      applyFound(found)
    }

    refresh()

    // Récupère la vraie candidature depuis le backend
    getApplications()
      .then((apps) => {
        const found =
          apps.find((a) => a.candidatEmail?.toLowerCase() === emailCourant()) ?? apps[0]
        applyFound(found)
      })
      .catch(() => null)

    const unsub = subscribeToStore(refresh)
    return () => unsub()
  }, [])

  const handleUpload = (docName: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!app) {
      showToast('Créez d’abord votre candidature avant de déposer des documents.', 'info')
      return
    }

    const newDoc: ApplicationDocument = {
      id: `doc-${Date.now()}`,
      nom: docName,
      type: file.name.split('.').pop()?.toUpperCase() || 'PDF',
      taille: `${(file.size / (1024 * 1024)).toFixed(1)} Mo`,
      dateUpload: new Date().toISOString().split('T')[0],
      statut: 'VALIDE'
    }

    // Replace if exists or append
    const filtered = docs.filter((d) => d.nom.toLowerCase() !== docName.toLowerCase())
    const next = [...filtered, newDoc]
    setDocs(next)
    updateStoreApplication(app.id, { documents: next })
    showToast(`Document « ${docName} » déposé avec succès !`, 'success')
  }

  const handleDelete = (docId: string, docName: string) => {
    const next = docs.filter((d) => d.id !== docId)
    setDocs(next)
    if (app) {
      updateStoreApplication(app.id, { documents: next })
    }
    showToast(`Document « ${docName} » supprimé.`, 'info')
  }

  const handleDownload = (docName: string) => {
    showToast(`Téléchargement de « ${docName} » démarré.`, 'success')
  }

  const findUploaded = (reqNom: string) =>
    docs.find(
      (d) =>
        d.nom.toLowerCase().includes(reqNom.toLowerCase()) ||
        reqNom.toLowerCase().includes(d.nom.toLowerCase())
    )

  // Compte uniquement les pièces obligatoires réellement déposées
  const deposes = REQUIRED_DOCS.filter((r) => findUploaded(r.nom)).length

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Fil d'Ariane */}
      <div>
        <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
          <Link to="/espace-candidat" className="hover:underline">Espace candidat</Link> / Mes pièces justificatives
        </nav>
        <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy">
          Gestion de vos pièces justificatives
        </h1>
        <p className="mt-1 text-xs text-muted">
          Tous vos documents sont numérisés, chiffrés et vérifiés par l'équipe des admissions de l'IIT et de l'ISB.
        </p>
      </div>

      {/* Aucun dossier */}
      {!app && (
        <div className="card p-6 text-center border-dashed border-2">
          <p className="text-sm font-bold text-navy">Vous n'avez pas encore de candidature</p>
          <p className="mt-1 text-xs text-muted">
            Créez votre candidature pour pouvoir déposer vos pièces justificatives.
          </p>
          <Link to="/espace-candidat/candidature" className="btn-gold mt-4 text-xs inline-block">
            Commencer ma candidature →
          </Link>
        </div>
      )}

      {/* Grille des pièces obligatoires */}
      <div className="card p-6 border-t-4 border-t-navy space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="text-sm font-bold text-navy uppercase tracking-wider">
            Checklist des documents obligatoires
          </h2>
          <span className="pill bg-navy-light text-navy font-bold text-xs">
            {deposes} / {REQUIRED_DOCS.length} déposés
          </span>
        </div>

        <div className="space-y-4">
          {REQUIRED_DOCS.map((req) => {
            const uploaded = findUploaded(req.nom)
            return (
              <div
                key={req.nom}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg border border-line bg-canvas/40 hover:bg-canvas transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded bg-white border border-line text-navy shrink-0 mt-0.5">
                    <IconDocument size={18} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm text-navy">{req.nom}</p>
                      {uploaded ? (
                        <Badge tone="green">Déposé ({uploaded.taille})</Badge>
                      ) : (
                        <Badge tone="orange">À déposer</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted mt-0.5">{req.desc}</p>
                    {uploaded && (
                      <p className="text-[10px] text-muted mt-1">
                        Fichier : {uploaded.type} · Ajouté le {uploaded.dateUpload}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {uploaded ? (
                    <>
                      <button
                        onClick={() => handleDownload(uploaded.nom)}
                        className="btn-outline text-xs py-1.5 px-3 flex items-center gap-1"
                        title="Télécharger l'aperçu"
                      >
                        <IconDownload size={12} />
                        Télécharger
                      </button>
                      <button
                        onClick={() => handleDelete(uploaded.id, uploaded.nom)}
                        className="btn-outline text-xs py-1.5 px-2 text-muted hover:text-red-600"
                        title="Supprimer la pièce"
                      >
                        <IconTrash size={12} />
                      </button>
                    </>
                  ) : (
                    <label
                      className={`btn-primary text-xs py-1.5 px-4 flex items-center gap-1.5 font-bold shadow-sm ${
                        app ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <IconUpload size={12} />
                      <span>Ajouter le fichier</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        disabled={!app}
                        onChange={(e) => handleUpload(req.nom, e)}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Conseils & Consignes */}
      <div className="card p-5 bg-navy-light/40 border border-navy/15 text-xs text-navy space-y-2">
        <p className="font-bold">Consignes importantes concernant vos justificatifs :</p>
        <ul className="list-disc list-inside space-y-1 text-muted">
          <li>Chaque document ne doit pas dépasser 10 Mo.</li>
          <li>Les scans doivent être nets, cadrés et lisibles sans reflet.</li>
          <li>Pour les diplômes étrangers, joindre une traduction assermentée le cas échéant.</li>
        </ul>
      </div>
    </div>
  )
}