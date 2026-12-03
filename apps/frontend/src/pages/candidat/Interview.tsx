
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import { getUser } from '../../services/auth'
import {
  selectInterviewSlot
} from '../../services/interviews'
import {
  getStoreApplications,
  getStoreInterviewSlots,
  getStoreInterviews,
  subscribeToStore
} from '../../services/store'
import type { Interview, InterviewSlot, Application } from '../../types'
import { useToast } from '../../components/ui/Toast'
import { IconCheck } from '../../components/ui/Icons'

export default function InterviewPage() {
  const { showToast } = useToast()
  const [app, setApp] = useState<Application | null>(null)
  const [interview, setInterview] = useState<Interview | null>(null)
  const [slots, setSlots] = useState<InterviewSlot[]>([])
  const [selectedSlotId, setSelectedSlotId] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const refresh = () => {
      const u = getUser()
      const apps = getStoreApplications()

      // Récupérer uniquement la candidature de l'utilisateur connecté
      const myApp = apps.find(
        (a) => a.candidatEmail?.toLowerCase() === u?.email?.toLowerCase()
      )

      setApp(myApp || null)

      const interviews = getStoreInterviews()

      // Récupérer uniquement l'entretien lié à sa candidature
      const myInt = myApp
        ? interviews.find((i) => i.applicationId === myApp.id)
        : undefined

      setInterview(myInt || null)

      const availableSlots = getStoreInterviewSlots()
      setSlots(availableSlots)
    }

    refresh()
    const unsub = subscribeToStore(refresh)
    return () => unsub()
  }, [])

  const handleSelectSlot = async () => {
    if (!selectedSlotId || !app) {
      showToast('Veuillez sélectionner un créneau disponible dans la liste.', 'error')
      return
    }

    setSubmitting(true)
    try {
      const interviewId = interview?.id || app.interviewId || app.id
      const updated = await selectInterviewSlot(interviewId, selectedSlotId)
      if (updated) {
        setInterview(updated)
      }
      showToast('Créneau d’entretien sélectionné avec succès ! (POST /interviews/{id}/slot-selection)', 'success')
    } catch (e: any) {
      showToast(e.message || 'Erreur lors de la sélection du créneau.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const isScheduled = interview && (interview.statut === 'PLANIFIE' || interview.statut === 'CONFIRME')

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Fil d'Ariane */}
      <div>
        <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
          <Link to="/espace-candidat" className="hover:underline">Espace candidat</Link> / Mon entretien
        </nav>
        <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy">
          Entretien de sélection & d’orientation (SA-5)
        </h1>
        <p className="mt-1 text-xs text-muted">
          L’entretien individuel permet d’évaluer vos motivations et d’échanger avec un membre de la commission pédagogique IIT / ISB.
        </p>
      </div>

      {/* État actuel de l'entretien */}
      {isScheduled ? (
        <div className="card p-6 border-t-4 border-t-emerald-600 space-y-5 bg-gradient-to-br from-white to-emerald-50/20">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-full bg-emerald-100 text-emerald-800">
                <IconCheck size={24} />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Rendez-vous planifié</span>
                <h2 className="text-lg font-bold text-navy">Votre entretien d’admission est confirmé</h2>
                <p className="text-xs text-muted">Référence entretien : {interview.id}</p>
              </div>
            </div>
            <Badge tone="green">
              {interview.statut === 'CONFIRME' ? 'Confirmé par la commission' : 'En attente de confirmation'}
            </Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 bg-white p-4 rounded-xl border border-line text-xs">
            <div>
              <p className="text-muted font-semibold">Date & Heure</p>
              <p className="text-sm font-bold text-navy mt-1">
                {interview.slot?.date} de {interview.slot?.heureDebut} à {interview.slot?.heureFin}
              </p>
            </div>
            <div>
              <p className="text-muted font-semibold">Examinateur pédagogique</p>
              <p className="text-sm font-bold text-navy mt-1">{interview.slot?.intervenant}</p>
            </div>
            <div>
              <p className="text-muted font-semibold">Modalité de l’entretien</p>
              <p className="text-sm font-bold text-navy mt-1">
                {interview.slot?.mode === 'VISIOCONFERENCE' ? 'Visioconférence' : 'Présentiel Campus'}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-navy text-white text-xs space-y-2">
            <p className="font-bold">Informations d'accès :</p>
            {interview.slot?.mode === 'VISIOCONFERENCE' ? (
              <div className="flex items-center justify-between gap-4">
                <span>Lien de connexion vidéo : Teams / Google Meet</span>
                <a
                  href={interview.lienVisio || 'https://meet.google.com/smartcampus-ent'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold text-xs py-1.5 px-4 font-bold"
                >
                  Accéder à la visio →
                </a>
              </div>
            ) : (
              <p>Lieu : {interview.slot?.lieu || 'Campus IIT Technopole - Salle B12'}</p>
            )}
          </div>
        </div>
      ) : (
        <div className="card p-6 border-t-4 border-t-gold space-y-5">
          <div className="border-b border-line pb-3">
            <h2 className="text-base font-bold text-navy">Sélectionnez votre créneau d'entretien (GET /interviews/{'{id}'}/slots)</h2>
            <p className="text-xs text-muted mt-0.5">
              Choisissez la date et l'horaire qui conviennent le mieux à votre emploi du temps :
            </p>
          </div>

          <div className="space-y-2.5">
            {slots.map((slot) => (
              <label
                key={slot.id}
                className={`flex items-center justify-between p-3.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                  !slot.disponible
                    ? 'opacity-40 bg-line/40 cursor-not-allowed border-line'
                    : selectedSlotId === slot.id
                    ? 'border-navy bg-navy-light/60 font-semibold text-navy'
                    : 'border-line bg-white hover:bg-canvas'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="slot"
                    value={slot.id}
                    disabled={!slot.disponible}
                    checked={selectedSlotId === slot.id}
                    onChange={() => setSelectedSlotId(slot.id)}
                    className="accent-navy h-4 w-4"
                  />
                  <div>
                    <p className="font-bold text-sm text-navy">
                      {slot.date} · de {slot.heureDebut} à {slot.heureFin}
                    </p>
                    <p className="text-[11px] text-muted">{slot.intervenant} · {slot.lieu}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge tone={slot.mode === 'VISIOCONFERENCE' ? 'blue' : 'green'}>
                    {slot.mode === 'VISIOCONFERENCE' ? 'Visioconférence' : 'Présentiel'}
                  </Badge>
                  {!slot.disponible && <span className="text-[10px] text-red-600 font-bold">Complet</span>}
                </div>
              </label>
            ))}
          </div>

          <div className="pt-3 border-t border-line flex items-center justify-between">
            <span className="text-xs text-muted">
              {slots.filter((s) => s.disponible).length} créneaux encore disponibles
            </span>
            <button
              onClick={handleSelectSlot}
              disabled={submitting || !selectedSlotId}
              className="btn-gold px-6 py-2.5 text-xs font-bold shadow disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {submitting ? 'Validation...' : 'Valider ce créneau (POST /interviews/{id}/slot-selection) →'}
            </button>
          </div>
        </div>
      )}

      {/* Guide de préparation */}
      <div className="card p-6 bg-canvas border border-line space-y-3">
        <h3 className="font-bold text-navy text-sm">Comment préparer votre entretien ?</h3>
        <div className="grid gap-4 sm:grid-cols-3 text-xs text-muted">
          <div className="p-3 bg-white rounded-lg border border-line">
            <p className="font-bold text-navy">1. Présentation de votre parcours</p>
            <p className="mt-1">Préparez un résumé de 2 à 3 minutes sur vos études antérieures, vos projets personnels et vos réussites.</p>
          </div>
          <div className="p-3 bg-white rounded-lg border border-line">
            <p className="font-bold text-navy">2. Vos motivations pour l'IIT ou l'ISB</p>
            <p className="mt-1">Expliquez pourquoi vous avez choisi cette formation et comment elle s'inscrit dans votre projet d'avenir.</p>
          </div>
          <div className="p-3 bg-white rounded-lg border border-line">
            <p className="font-bold text-navy">3. Questions à l'examinateur</p>
            <p className="mt-1">L'entretien est un échange mutuel. N'hésitez pas à poser des questions sur les stages, les cours ou la vie de campus.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
