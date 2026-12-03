import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import { getUser } from '../../services/auth'
import {
  createApplication,
  patchApplication,
  submitApplicationConsent
} from '../../services/applications'
import { getStoreApplications, updateStoreApplication } from '../../services/store'
import { getFormations } from '../../services/formations'
import type { Formation, ApplicationDocument } from '../../types'
import { useToast } from '../../components/ui/Toast'
import { IconDocument, IconUpload, IconTrash, IconArrowLeft, IconArrowRight } from '../../components/ui/Icons'

const STEPS = [
  'Informations personnelles',
  'Choix de formation',
  'Pièces justificatives',
  'Consentement & Validation'
]

export default function ApplicationPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [searchParams] = useSearchParams()
  const queryFormationId = searchParams.get('formationId')

  // Catalogue réel (API) : les identifiants correspondent à ceux de la base.
  const [formations, setFormations] = useState<Formation[]>([])
  const [currentStep, setCurrentStep] = useState(0)
  const [saving, setSaving] = useState(false)

  // Current application state
  const [appId, setAppId] = useState<string>('')
  const [formData, setFormData] = useState({
    prenom: '',
    nom: '',
    email: '',
    telephone: '+216 20 000 142',
    dateNaissance: '2004-09-18',
    nationalite: 'Tunisienne',
    adresse: 'Avenue Habib Bourguiba',
    ville: 'Sfax',
    pays: 'Tunisie',
    dernierDiplome: 'Baccalauréat Scientifique',
    etablissementOrigine: 'Lycée Pilote de Sfax',
    moyenneDerniereAnnee: 15.5,
    formationId: queryFormationId ? Number(queryFormationId) : 1,
    consentementRgpd: false
  })

  const [documents, setDocuments] = useState<ApplicationDocument[]>([])

  useEffect(() => {
    getFormations().then(setFormations)

    const u = getUser()
    const apps = getStoreApplications()
    const myApp = apps.find((a) => a.candidatEmail?.toLowerCase() === u?.email?.toLowerCase())

    if (myApp) {
      setAppId(myApp.id)
      setFormData({
        prenom: myApp.candidatPrenom || u?.prenom || '',
        nom: myApp.candidatNom || u?.nom || '',
        email: myApp.candidatEmail || u?.email || '',
        telephone: myApp.candidatTelephone || '+216 20 000 142',
        dateNaissance: myApp.dateNaissance || '2004-09-18',
        nationalite: myApp.nationalite || 'Tunisienne',
        adresse: myApp.adresse || 'Route de Soukra, Sfax',
        ville: myApp.ville || 'Sfax',
        pays: myApp.pays || 'Tunisie',
        dernierDiplome: myApp.dernierDiplome || 'Baccalauréat Mathématiques',
        etablissementOrigine: myApp.etablissementOrigine || 'Lycée Pilote de Sfax',
        moyenneDerniereAnnee: myApp.moyenneDerniereAnnee || 15.5,
        formationId: queryFormationId ? Number(queryFormationId) : myApp.formationId || 1,
        consentementRgpd: !!myApp.consentementRgpd
      })
      if (myApp.documents && myApp.documents.length) {
        setDocuments(myApp.documents)
      }
    } else {
      // Initialize new form
      setFormData((prev) => ({
        ...prev,
        prenom: u?.prenom || 'Nouveau',
        nom: u?.nom || 'Candidat',
        email: u?.email || 'candidat@exemple.com',
        formationId: queryFormationId ? Number(queryFormationId) : 1
      }))
    }
  }, [queryFormationId])

  const selectedFormation = formations.find((f) => f.id === formData.formationId) || formations[0]
  if (!selectedFormation) {
  return <div className="p-8 text-center text-sm text-muted">Chargement…</div>
}

  const handleSaveDraft = async () => {
    setSaving(true)
    try {
      if (appId) {
        await patchApplication(appId, {
          candidatPrenom: formData.prenom,
          candidatNom: formData.nom,
          candidatEmail: formData.email,
          candidatTelephone: formData.telephone,
          dernierDiplome: formData.dernierDiplome,
          formationId: formData.formationId,
          documents
        })
      } else {
        const created = await createApplication({
          candidatPrenom: formData.prenom,
          candidatNom: formData.nom,
          candidatEmail: formData.email,
          candidatTelephone: formData.telephone,
          dernierDiplome: formData.dernierDiplome,
          formationId: formData.formationId,
          formationTitre: selectedFormation?.titre,
          institution: selectedFormation?.institution,
          statut: 'BROUILLON',
          documents
        })
        if (created?.id) setAppId(created.id)
      }
      showToast('Brouillon de candidature enregistré avec succès !', 'success')
    } catch (e: any) {
      showToast(e.message || 'Erreur lors de la sauvegarde du brouillon.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || !files[0]) return
    const file = files[0]
    const newDoc: ApplicationDocument = {
      id: `doc-${Date.now()}`,
      nom: file.name.replace(/\.[^/.]+$/, ''),
      type: file.name.split('.').pop()?.toUpperCase() || 'PDF',
      taille: `${(file.size / (1024 * 1024)).toFixed(1)} Mo`,
      dateUpload: new Date().toISOString().split('T')[0],
      statut: 'VALIDE'
    }
    const next = [...documents, newDoc]
    setDocuments(next)
    showToast(`Fichier « ${file.name} » ajouté à votre dossier.`, 'success')
    if (appId) {
      updateStoreApplication(appId, { documents: next })
    }
  }

  const handleDeleteDoc = (id: string) => {
    const next = documents.filter((d) => d.id !== id)
    setDocuments(next)
    showToast('Document supprimé.', 'info')
    if (appId) {
      updateStoreApplication(appId, { documents: next })
    }
  }

  const handleSubmitFinal = async () => {
    if (!formData.consentementRgpd) {
      showToast('Veuillez cocher la case d’acceptation du règlement et RGPD.', 'error')
      return
    }

    setSaving(true)
    try {
      let targetId = appId
      if (!targetId) {
        const created = await createApplication({
          candidatPrenom: formData.prenom,
          candidatNom: formData.nom,
          candidatEmail: formData.email,
          candidatTelephone: formData.telephone,
          dernierDiplome: formData.dernierDiplome,
          formationId: formData.formationId,
          documents,
          statut: 'SOUMISE'
        })
        targetId = created.id
        setAppId(created.id)
      } else {
        await patchApplication(targetId, {
          candidatPrenom: formData.prenom,
          candidatNom: formData.nom,
          candidatEmail: formData.email,
          candidatTelephone: formData.telephone,
          dernierDiplome: formData.dernierDiplome,
          formationId: formData.formationId,
          formationTitre: selectedFormation?.titre,
          institution: selectedFormation?.institution,
          documents,
          statut: 'SOUMISE'
        })
      }

      await submitApplicationConsent(targetId)
      showToast('Votre candidature a été officiellement transmise aux admissions !', 'success')
      navigate('/espace-candidat')
    } catch (e: any) {
      showToast(e.message || 'Erreur lors de la transmission de la candidature.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Fil d'Ariane & Titre */}
      <div>
        <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
          <Link to="/espace-candidat" className="hover:underline">Espace candidat</Link> / Candidature {appId && `(${appId})`}
        </nav>
        <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy">
          Dossier de candidature 2027-2028
        </h1>
        <p className="mt-1 text-xs text-muted">
          Complétez les informations requises à chaque étape. Vous pouvez enregistrer votre brouillon et revenir à tout moment.
        </p>
      </div>

      {/* Barre d'étapes (Stepper) */}
      <ol className="card p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-semibold">
        {STEPS.map((s, i) => (
          <li
            key={s}
            onClick={() => setCurrentStep(i)}
            className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
              currentStep === i
                ? 'bg-navy text-white shadow-sm'
                : i < currentStep
                ? 'text-navy bg-navy-light/40 hover:bg-navy-light'
                : 'text-muted hover:bg-canvas'
            }`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                currentStep === i
                  ? 'bg-white text-navy'
                  : i < currentStep
                  ? 'bg-emerald-600 text-white'
                  : 'bg-line text-muted'
              }`}
            >
              {i < currentStep ? '✓' : i + 1}
            </span>
            <span className="truncate">{s}</span>
          </li>
        ))}
      </ol>

      {/* Contenu de l'étape courante */}
      <div className="grid gap-6 lg:grid-cols-[1.8fr_1fr]">
        <div className="card p-6 border-t-4 border-t-navy space-y-5">
          {/* ÉTAPE 0 : Informations personnelles */}
          {currentStep === 0 && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-navy border-b border-line pb-2">
                Étape 1 : Informations personnelles & État civil
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs font-semibold text-ink">
                  Prénom *
                  <input
                    value={formData.prenom}
                    onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                    className="input mt-1"
                    placeholder="Votre prénom"
                  />
                </label>
                <label className="block text-xs font-semibold text-ink">
                  Nom *
                  <input
                    value={formData.nom}
                    onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                    className="input mt-1"
                    placeholder="Votre nom"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs font-semibold text-ink">
                  Adresse e-mail *
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="input mt-1"
                    placeholder="votre.email@exemple.com"
                  />
                </label>
                <label className="block text-xs font-semibold text-ink">
                  Téléphone mobile *
                  <input
                    value={formData.telephone}
                    onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                    className="input mt-1"
                    placeholder="+216 00 000 000"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs font-semibold text-ink">
                  Date de naissance *
                  <input
                    type="date"
                    value={formData.dateNaissance}
                    onChange={(e) => setFormData({ ...formData, dateNaissance: e.target.value })}
                    className="input mt-1"
                  />
                </label>
                <label className="block text-xs font-semibold text-ink">
                  Nationalité *
                  <input
                    value={formData.nationalite}
                    onChange={(e) => setFormData({ ...formData, nationalite: e.target.value })}
                    className="input mt-1"
                    placeholder="Ex: Tunisienne"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block text-xs font-semibold text-ink sm:col-span-2">
                  Adresse de résidence *
                  <input
                    value={formData.adresse}
                    onChange={(e) => setFormData({ ...formData, adresse: e.target.value })}
                    className="input mt-1"
                    placeholder="Rue, avenue, quartier..."
                  />
                </label>
                <label className="block text-xs font-semibold text-ink">
                  Ville & Pays *
                  <input
                    value={formData.ville}
                    onChange={(e) => setFormData({ ...formData, ville: e.target.value })}
                    className="input mt-1"
                    placeholder="Sfax, Tunisie"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ÉTAPE 1 : Parcours & Choix de formation */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-navy border-b border-line pb-2">
                Étape 2 : Parcours académique antérieur & Vœu de formation
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs font-semibold text-ink">
                  Dernier diplôme obtenu ou préparé *
                  <input
                    value={formData.dernierDiplome}
                    onChange={(e) => setFormData({ ...formData, dernierDiplome: e.target.value })}
                    className="input mt-1"
                    placeholder="Ex: Baccalauréat Mathématiques, Licence..."
                  />
                </label>
                <label className="block text-xs font-semibold text-ink">
                  Établissement d’origine *
                  <input
                    value={formData.etablissementOrigine}
                    onChange={(e) => setFormData({ ...formData, etablissementOrigine: e.target.value })}
                    className="input mt-1"
                    placeholder="Ex: Lycée Pilote de Sfax, Faculté..."
                  />
                </label>
              </div>

              <div className="max-w-xs">
                <label className="block text-xs font-semibold text-ink">
                  Moyenne générale / 20 *
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="20"
                    value={formData.moyenneDerniereAnnee}
                    onChange={(e) => setFormData({ ...formData, moyenneDerniereAnnee: parseFloat(e.target.value) || 0 })}
                    className="input mt-1"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-line space-y-2">
                <label className="block text-xs font-bold text-navy uppercase">
                  Choisir la formation souhaitée (Catalogue IIT / ISB) *
                </label>
                <select
                  value={formData.formationId}
                  onChange={(e) => setFormData({ ...formData, formationId: Number(e.target.value) })}
                  className="input font-semibold text-navy text-sm cursor-pointer"
                >
                  {formations.map((f) => (
                    <option key={f.id} value={f.id}>
                      [{f.institution}] {f.titre}{f.niveau ? ` (${f.niveau})` : ''}
                    </option>
                  ))}
                </select>
                {selectedFormation && (
                  <div className="p-3 rounded bg-canvas border border-line text-xs space-y-1">
                    <p className="font-bold text-navy">{selectedFormation.titre}</p>
                    {selectedFormation.niveau && <p className="text-muted">{selectedFormation.niveau}</p>}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ÉTAPE 2 : Pièces justificatives */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-navy border-b border-line pb-2">
                Étape 3 : Pièces justificatives requises (SA-21)
              </h2>
              <p className="text-xs text-muted">
                Déposez les pièces indispensables à l’étude de votre dossier. Formats : PDF, JPG, PNG (10 Mo max).
              </p>

              <label className="block cursor-pointer rounded-xl border-2 border-dashed border-navy/30 bg-navy-light/30 p-6 text-center hover:bg-navy-light/50 transition-colors">
                <IconUpload size={24} className="mx-auto text-navy" />
                <span className="mt-2 block font-bold text-xs text-navy">
                  Cliquez ici pour déposer un document
                </span>
                <span className="block text-[11px] text-muted">ou glissez-déposez un fichier</span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>

              <div className="space-y-2 pt-2">
                <p className="text-xs font-bold text-navy">Documents actuellement dans votre dossier :</p>
                <ul className="divide-y divide-line">
                  {documents.map((d) => (
                    <li key={d.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <IconDocument size={16} className="text-navy" />
                        <div>
                          <p className="font-semibold text-navy">{d.nom}</p>
                          <p className="text-[10px] text-muted">{d.type} · {d.taille} · Déposé le {d.dateUpload}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone="green">Conforme</Badge>
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(d.id)}
                          className="p-1 text-muted hover:text-red-600 transition-colors"
                          title="Supprimer la pièce"
                        >
                          <IconTrash size={14} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* ÉTAPE 3 : Vérification, Consentement & Validation (POST /applications/{id}/consent) */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-navy border-b border-line pb-2">
                Étape 4 : Récapitulatif et Consentement officiel (SA-5)
              </h2>

              <div className="rounded-lg bg-canvas p-4 border border-line text-xs space-y-2">
                <div className="flex justify-between border-b border-line/60 pb-1.5">
                  <span className="text-muted">Candidat :</span>
                  <span className="font-bold text-navy">{formData.prenom} {formData.nom}</span>
                </div>
                <div className="flex justify-between border-b border-line/60 pb-1.5">
                  <span className="text-muted">E-mail :</span>
                  <span className="font-semibold text-navy">{formData.email}</span>
                </div>
                <div className="flex justify-between border-b border-line/60 pb-1.5">
                  <span className="text-muted">Formation sélectionnée :</span>
                  <span className="font-bold text-navy">{selectedFormation?.titre} ({selectedFormation?.institution})</span>
                </div>
                <div className="flex justify-between border-b border-line/60 pb-1.5">
                  <span className="text-muted">Dernier diplôme :</span>
                  <span className="font-semibold text-navy">{formData.dernierDiplome} ({formData.moyenneDerniereAnnee}/20)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Pièces jointes :</span>
                  <span className="font-bold text-emerald-700">{documents.length} pièces validées</span>
                </div>
              </div>

              {/* Case à cocher Consentement RGPD */}
              <div className="card p-4 bg-navy-light/40 border border-navy/20">
                <label className="flex items-start gap-3 text-xs text-navy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.consentementRgpd}
                    onChange={(e) => setFormData({ ...formData, consentementRgpd: e.target.checked })}
                    className="accent-navy h-4 w-4 rounded mt-0.5"
                  />
                  <span>
                    <strong>Consentement officiel (POST /applications/{'{id}'}/consent) :</strong> Je certifie sur l’honneur l’exactitude de l’ensemble des informations fournies et des pièces jointes déposées. J’autorise l’Institut International de Technologie (IIT) et l’International School of Business (ISB) à traiter mes données personnelles dans le cadre de la procédure d’admission 2027-2028.
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Boutons de navigation du formulaire */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <div className="flex items-center gap-2">
              {currentStep > 0 && (
                <button
                  type="button"
                  onClick={() => setCurrentStep(currentStep - 1)}
                  className="btn-outline text-xs py-2 px-3 flex items-center gap-1"
                >
                  <IconArrowLeft size={12} />
                  Précédent
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={saving}
                className="btn-outline text-xs py-2 px-3 text-muted hover:text-navy"
              >
                {saving ? 'Sauvegarde...' : 'Enregistrer le brouillon'}
              </button>
            </div>

            <div>
              {currentStep < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentStep(currentStep + 1)}
                  className="btn-primary text-xs py-2 px-4 flex items-center gap-1 font-bold"
                >
                  Étape suivante
                  <IconArrowRight size={12} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitFinal}
                  disabled={saving || !formData.consentementRgpd}
                  className="btn-gold text-xs py-2.5 px-6 font-bold shadow disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Transmission en cours...' : 'Transmettre officiellement mon dossier →'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Récapitulatif Rapide */}
        <div className="space-y-6">
          <section className="card p-5 border-t-4 border-t-gold space-y-3">
            <h3 className="font-bold text-sm text-navy">Formation ciblée</h3>
            {selectedFormation ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="pill bg-navy text-white text-[10px]">{selectedFormation.institution}</span>
                  {selectedFormation.niveau && (
                    <span className="text-xs font-semibold text-muted">{selectedFormation.niveau}</span>
                  )}
                </div>
                <p className="font-bold text-sm text-navy">{selectedFormation.titre}</p>
              </>
            ) : (
              <p className="text-xs text-muted">Chargement du catalogue…</p>
            )}
          </section>

          <section className="card p-5 bg-navy-light/40 border border-navy/15 text-xs text-navy space-y-2">
            <p className="font-bold">Conseil SmartCampus AI :</p>
            <p className="text-muted leading-relaxed">
              Assurez-vous que vos relevés de notes comportent le tampon officiel de votre faculté ou lycée d’origine pour accélérer le traitement par le jury pédagogique.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
