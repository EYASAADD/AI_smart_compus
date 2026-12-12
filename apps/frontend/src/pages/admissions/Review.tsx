import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import {
  getStoreApplications,
  updateStoreApplication,
  subscribeToStore
} from '../../services/store'
import {
  getApplicationById,
  patchApplication,
  addApplicationNote
} from '../../services/applications'
import { getUser } from '../../services/auth'
import type { Application, Tone } from '../../types'
import { useToast } from '../../components/ui/Toast'
import {
  IconArrowLeft,
  IconDocument,
  IconDownload,
  IconBot,
  IconMessage
} from '../../components/ui/Icons'

const STATUS_TONES: Record<string, Tone> = {
  BROUILLON: 'gray',
  SOUMISE: 'blue',
  EN_COURS: 'blue',
  ENTRETIEN_PLANIFIE: 'orange',
  ACCEPTEE: 'green',
  REFUSEE: 'gray',
  INCOMPLET: 'orange'
}

const STATUS_LABELS: Record<string, string> = {
  BROUILLON: 'Brouillon',
  SOUMISE: 'À étudier',
  EN_COURS: 'En cours d’examen',
  ENTRETIEN_PLANIFIE: 'Entretien planifié',
  ACCEPTEE: 'Admis',
  REFUSEE: 'Refusé',
  INCOMPLET: 'Incomplet'
}

export default function ApplicationReview() {
  const { id } = useParams<{ id: string }>()
  const { showToast } = useToast()

  const [app, setApp] = useState<Application | null>(null)
  const [activeDocIdx, setActiveDocIdx] = useState(0)
  const [newNote, setNewNote] = useState('')
  const [decisionMotif, setDecisionMotif] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const refresh = () => {
      const apps = getStoreApplications()
      const found = apps.find((x) => x.id === id) || apps[0]
      setApp(found || null)
    }
    refresh()
    if (id) {
      getApplicationById(id).then((res) => {
        if (res) setApp(res)
      }).catch(() => null)
    }
    const unsub = subscribeToStore(refresh)
    return () => unsub()
  }, [id])

  if (!app) {
    return (
      <div className="mx-auto max-w-4xl p-8 text-center text-muted">
        Candidature introuvable.
      </div>
    )
  }

  const currentUser = getUser()
  const evaluatorName = currentUser ? `${currentUser.prenom} ${currentUser.nom}` : 'Responsable Admissions'

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newNote.trim()) return

    try {
      await addApplicationNote(app.id, evaluatorName, newNote.trim())
      setNewNote('')
      showToast('Note interne enregistrée dans le dossier.', 'success')
    } catch {
      const notes = app.notesInternes ? [...app.notesInternes] : []
      notes.unshift({
        auteur: evaluatorName,
        date: new Date().toISOString(),
        texte: newNote.trim()
      })
      updateStoreApplication(app.id, { notesInternes: notes })
      setNewNote('')
      showToast('Note interne enregistrée dans le dossier.', 'success')
    }
  }

  const handleSetDecision = async (statut: 'ACCEPTEE' | 'REFUSEE' | 'ENTRETIEN_PLANIFIE' | 'INCOMPLET') => {
    setSaving(true)
    const decisionLabel =
      statut === 'ACCEPTEE'
        ? 'ADMIS'
        : statut === 'REFUSEE'
        ? 'REFUSE'
        : statut === 'ENTRETIEN_PLANIFIE'
        ? 'ENTRETIEN'
        : 'INCOMPLET'

    try {
      await patchApplication(app.id, {
        statut,
        decisionFinale: {
          decision: decisionLabel,
          date: new Date().toISOString(),
          auteur: evaluatorName,
          motif: decisionMotif || (statut === 'ACCEPTEE' ? 'Dossier académique validé par la commission' : 'Critères d’admission')
        }
      })
    } catch {
      updateStoreApplication(app.id, {
        statut,
        decisionFinale: {
          decision: decisionLabel,
          date: new Date().toISOString(),
          auteur: evaluatorName,
          motif: decisionMotif || (statut === 'ACCEPTEE' ? 'Dossier académique validé par la commission' : 'Critères d’admission')
        }
      })
    } finally {
      setSaving(false)
      showToast(`Décision d'admissibilité (${decisionLabel}) enregistrée avec succès !`, 'success')
    }
  }

  const activeDoc = app.documents?.[activeDocIdx] || app.documents?.[0]

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Retour & Header */}
      <div>
        <Link
          to="/service-admissions/candidatures"
          className="text-xs font-semibold text-navy hover:underline flex items-center gap-1"
        >
          <IconArrowLeft size={14} />
          Retour à la liste des candidatures
        </Link>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-navy">
                {app.candidatPrenom} {app.candidatNom}
              </h1>
              <span className="pill font-bold bg-navy text-white text-xs">{app.institution}</span>
            </div>
            <p className="text-xs text-muted mt-0.5">
              Identifiant : <strong>{app.id}</strong> · Formation demandée : <strong>{app.formationTitre}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge tone={STATUS_TONES[app.statut] || 'blue'}>
              {STATUS_LABELS[app.statut] || app.statut}
            </Badge>
          </div>
        </div>
      </div>

      {/* Informations Candidat */}
      <div className="card p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs bg-canvas/40">
        <div>
          <p className="text-muted font-medium">Adresse e-mail</p>
          <p className="font-bold text-navy mt-0.5">{app.candidatEmail}</p>
        </div>
        <div>
          <p className="text-muted font-medium">Téléphone</p>
          <p className="font-bold text-navy mt-0.5">{app.candidatTelephone || 'Non renseigné'}</p>
        </div>
        <div>
          <p className="text-muted font-medium">Dernier diplôme / Origine</p>
          <p className="font-bold text-navy mt-0.5 truncate">{app.dernierDiplome || 'Baccalauréat'}</p>
          <p className="text-[10px] text-muted">{app.etablissementOrigine}</p>
        </div>
        <div>
          <p className="text-muted font-medium">Moyenne déclarée</p>
          <p className="font-bold text-emerald-700 text-sm mt-0.5">{app.moyenneDerniereAnnee || 15.0} / 20</p>
        </div>
      </div>

      {/* Layout Visualiseur de documents & Synthèse IA */}
      <div className="grid gap-6 lg:grid-cols-[1.7fr_1.1fr]">
        {/* Colonne Gauche : Visionneuse de document */}
        <div className="card overflow-hidden border border-line">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5 bg-canvas text-xs">
            <span className="font-bold text-navy flex items-center gap-1.5">
              <IconDocument size={14} />
              {activeDoc?.nom || 'Document'} · {activeDoc?.type || 'PDF'}
            </span>
            <button
              onClick={() => showToast(`Téléchargement de « ${activeDoc?.nom} » simulé`, 'success')}
              className="text-xs font-semibold text-navy hover:underline flex items-center gap-1"
            >
              <IconDownload size={12} />
              Télécharger l'original
            </button>
          </div>

          {/* Prévisualisation simulée du document */}
          <div className="bg-navy-light/40 p-6 min-h-[380px] flex items-center justify-center">
            <div className="w-full max-w-md bg-white p-6 rounded-lg shadow-md border border-line space-y-4 text-xs">
              <div className="text-center border-b border-line pb-3">
                <span className="text-[9px] font-bold uppercase text-muted tracking-widest">
                  DOCUMENT NUMÉRISÉ SMARTCAMPUS
                </span>
                <h3 className="text-base font-extrabold text-navy mt-1">
                  {activeDoc?.nom || 'Relevé de notes officiel'}
                </h3>
                <p className="text-[10px] text-muted">
                  Candidat : {app.candidatPrenom} {app.candidatNom} · Session 2026-2027
                </p>
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-navy">Éléments certifiés conformes :</p>
                <div className="rounded bg-canvas p-3 border border-line/60 text-[11px] space-y-1">
                  <p>• Établissement certifiant : {app.etablissementOrigine || 'Université d’origine'}</p>
                  <p>• Intitulé : {app.dernierDiplome || 'Licence / Diplôme préparatoire'}</p>
                  <p>• Mention générale : Très Bien (Moyenne : {app.moyenneDerniereAnnee || 15.5} / 20)</p>
                  <p>• Signature et cachet d’authenticité vérifiés numériquement.</p>
                </div>
              </div>

              <div className="pt-2 text-center text-[10px] text-muted border-t border-line">
                Archivage légal sécurisé · Université Privée Nord-Américaine
              </div>
            </div>
          </div>

          {/* Liste des onglets de documents */}
          <div className="p-4 border-t border-line bg-white">
            <p className="text-xs font-bold text-navy mb-2">Pièces jointes au dossier :</p>
            <div className="flex flex-wrap gap-2">
              {app.documents?.map((d, idx) => (
                <button
                  key={d.id}
                  onClick={() => setActiveDocIdx(idx)}
                  className={`text-xs py-1.5 px-3 rounded border transition-colors flex items-center gap-1.5 ${
                    activeDocIdx === idx
                      ? 'bg-navy text-white font-bold border-navy shadow-sm'
                      : 'bg-canvas text-ink hover:bg-navy-light/60 border-line'
                  }`}
                >
                  <IconDocument size={12} />
                  <span>{d.nom}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Colonne Droite : Synthèse IA & Décision */}
        <div className="space-y-6">
          {/* Synthèse IA */}
          <section className="card p-5 bg-gradient-to-br from-navy-light/50 to-white border border-navy/20 space-y-3">
            <div className="flex items-center gap-2 text-navy">
              <IconBot size={18} />
              <h2 className="font-bold text-sm">Synthèse d’admissibilité IA</h2>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              Le dossier présente un taux de complétude de <strong>100%</strong>. Le profil académique ({app.dernierDiplome}) est en adéquation directe avec les prérequis du cursus <strong>{app.formationTitre}</strong>.
            </p>
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
              <p className="font-bold">Avis indicatif de l’assistant :</p>
              <p className="mt-0.5">Favorable pour passage en commission ou admission directe.</p>
            </div>
          </section>

          {/* Formulaire de Prise de Décision */}
          <section className="card p-5 border-t-4 border-t-gold space-y-4">
            <h2 className="font-bold text-navy text-sm">Évaluation & Décision du Jury</h2>

            <div>
              <label className="block text-xs font-semibold text-ink">
                Motif ou commentaire de décision (optionnel) :
                <textarea
                  rows={2}
                  value={decisionMotif}
                  onChange={(e) => setDecisionMotif(e.target.value)}
                  placeholder="Ex: Excellent dossier, admissible à l'entretien technique..."
                  className="input mt-1 text-xs resize-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                onClick={() => handleSetDecision('ACCEPTEE')}
                disabled={saving}
                className="btn-primary py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800"
              >
                ✓ Proposer l'admission
              </button>
              <button
                onClick={() => handleSetDecision('ENTRETIEN_PLANIFIE')}
                disabled={saving}
                className="btn-gold py-2 text-xs font-bold"
              >
                Convoquer entretien
              </button>
              <button
                onClick={() => handleSetDecision('INCOMPLET')}
                disabled={saving}
                className="btn-outline py-2 text-xs text-amber-700 hover:bg-amber-50"
              >
                Complément requis
              </button>
              <button
                onClick={() => handleSetDecision('REFUSEE')}
                disabled={saving}
                className="btn-outline py-2 text-xs text-red-600 hover:bg-red-50"
              >
                Refuser le dossier
              </button>
            </div>
          </section>

          {/* Fil des notes internes */}
          <section className="card p-5 space-y-3">
            <div className="flex items-center gap-2 text-navy">
              <IconMessage size={16} />
              <h2 className="font-bold text-sm">Notes internes de la commission</h2>
            </div>

            <form onSubmit={handleAddNote} className="space-y-2">
              <textarea
                rows={2}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Ajouter une remarque interne entre évaluateurs..."
                className="input text-xs resize-none"
              />
              <button
                type="submit"
                disabled={!newNote.trim()}
                className="btn-outline w-full text-xs py-1.5 font-semibold text-navy hover:bg-navy-light"
              >
                Enregistrer la note interne
              </button>
            </form>

            <div className="space-y-2 max-h-48 overflow-y-auto divide-y divide-line pt-2">
              {app.notesInternes && app.notesInternes.length > 0 ? (
                app.notesInternes.map((n, i) => (
                  <div key={i} className="pt-2 text-xs space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-navy">{n.auteur}</span>
                      <span className="text-muted">{new Date(n.date).toLocaleDateString('fr-FR')}</span>
                    </div>
                    <p className="text-ink/80">{n.texte}</p>
                  </div>
                ))
              ) : (
                <p className="text-[11px] text-muted text-center py-2">Aucune note interne pour l'instant.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
