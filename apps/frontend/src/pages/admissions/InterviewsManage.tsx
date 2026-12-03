import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import Stat from '../../components/ui/Stat'
import Modal from '../../components/ui/Modal'
import {
  getStoreInterviews,
  subscribeToStore
} from '../../services/store'
import {
  confirmInterview,
  recordInterviewDecision
} from '../../services/interviews'
import { getUser } from '../../services/auth'
import type { Interview, Tone } from '../../types'
import { useToast } from '../../components/ui/Toast'

const STATUS_TONES: Record<string, Tone> = {
  EN_ATTENTE_CRENEAU: 'orange',
  PLANIFIE: 'blue',
  CONFIRME: 'green',
  TERMINE: 'gray',
  ANNULE: 'gray'
}

export default function InterviewsManage() {
  const { showToast } = useToast()
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null)
  const [decisionModalOpen, setDecisionModalOpen] = useState(false)
  const [decisionType, setDecisionType] = useState<'FAVORABLE' | 'DEFAVORABLE' | 'EN_DELIBERATION'>('FAVORABLE')
  const [comments, setComments] = useState('')

  useEffect(() => {
    const refresh = () => {
      setInterviews(getStoreInterviews())
    }
    refresh()
    const unsub = subscribeToStore(refresh)
    return () => unsub()
  }, [])

  const handleConfirm = async (id: string) => {
    try {
      await confirmInterview(id)
      showToast('Entretien confirmé par le responsable ! (POST /interviews/{id}/confirm)', 'success')
    } catch (e: any) {
      showToast(e.message || 'Erreur lors de la confirmation.', 'error')
    }
  }

  const handleOpenDecisionModal = (interview: Interview) => {
    setSelectedInterview(interview)
    setDecisionType(interview.decision || 'FAVORABLE')
    setComments(interview.commentaires || '')
    setDecisionModalOpen(true)
  }

  const handleSaveDecision = async () => {
    if (!selectedInterview) return
    const user = getUser()
    const evaluator = user ? `${user.prenom} ${user.nom}` : 'Responsable Entretien'

    try {
      await recordInterviewDecision(selectedInterview.id, decisionType, comments, evaluator)
      setDecisionModalOpen(false)
      showToast(`Décision d'entretien (${decisionType}) enregistrée avec succès ! (POST /interviews/{id}/decision)`, 'success')
    } catch (e: any) {
      showToast(e.message || 'Erreur lors de la saisie de la décision.', 'error')
    }
  }

  const confirmedCount = interviews.filter((i) => i.statut === 'CONFIRME').length
  const pendingCount = interviews.filter((i) => i.statut === 'PLANIFIE').length
  const finishedCount = interviews.filter((i) => i.statut === 'TERMINE').length

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div>
        <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
          <Link to="/service-admissions" className="hover:underline">Admissions</Link> / Entretiens & Décisions
        </nav>
        <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy">
          Gestion des entretiens & Décisions de jury (SA-5)
        </h1>
        <p className="mt-1 text-xs text-muted">
          Confirmez les rendez-vous pris par les candidats et saisissez les avis d'évaluation pédagogique.
        </p>
      </div>

      {/* KPI Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Entretiens planifiés" value={pendingCount} hint="En attente de confirmation finale" />
        <Stat label="Entretiens confirmés" value={confirmedCount} hint="Rendez-vous validés par les enseignants" />
        <Stat label="Entretiens évalués" value={finishedCount} hint="Décisions de jury prononcées" />
      </div>

      {/* Tableau des Entretiens */}
      <section className="card p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <h2 className="text-sm font-bold text-navy uppercase tracking-wider">
            Liste des entretiens programmés
          </h2>
          <span className="text-xs text-muted font-semibold">
            {interviews.length} entretiens au total
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] uppercase text-muted border-b border-line bg-canvas/40">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Candidat</th>
                <th className="py-2.5 px-3 font-semibold">Formation</th>
                <th className="py-2.5 px-3 font-semibold">Créneau & Date</th>
                <th className="py-2.5 px-3 font-semibold">Examinateur</th>
                <th className="py-2.5 px-3 font-semibold">Modalité</th>
                <th className="py-2.5 px-3 font-semibold">Statut</th>
                <th className="py-2.5 px-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {interviews.map((item) => (
                <tr key={item.id} className="hover:bg-canvas/50 transition-colors">
                  <td className="py-3 px-3">
                    <p className="font-bold text-navy">{item.candidatNom}</p>
                    <p className="text-[10px] text-muted">{item.candidatEmail}</p>
                  </td>
                  <td className="px-3">
                    <p className="font-medium text-navy truncate max-w-[200px]">{item.formationTitre}</p>
                    <Link
                      to={`/service-admissions/candidatures/${item.applicationId}`}
                      className="text-[10px] text-navy font-semibold hover:underline"
                    >
                      Dossier : {item.applicationId}
                    </Link>
                  </td>
                  <td className="px-3">
                    <p className="font-semibold text-navy">{item.slot?.date || 'À définir'}</p>
                    <p className="text-[10px] text-muted">
                      {item.slot ? `${item.slot.heureDebut} - ${item.slot.heureFin}` : ''}
                    </p>
                  </td>
                  <td className="px-3">
                    <p className="font-medium text-ink">{item.slot?.intervenant || 'Commission'}</p>
                  </td>
                  <td className="px-3">
                    <span className="pill text-[10px]">
                      {item.slot?.mode === 'VISIOCONFERENCE' ? 'Visioconférence' : 'Présentiel'}
                    </span>
                  </td>
                  <td className="px-3">
                    <Badge tone={STATUS_TONES[item.statut] || 'gray'}>
                      {item.statut === 'CONFIRME'
                        ? 'Confirmé'
                        : item.statut === 'PLANIFIE'
                        ? 'À confirmer'
                        : item.statut === 'TERMINE'
                        ? 'Évalué'
                        : item.statut}
                    </Badge>
                  </td>
                  <td className="px-3 text-right space-x-2">
                    {item.statut === 'PLANIFIE' && (
                      <button
                        onClick={() => handleConfirm(item.id)}
                        className="btn-primary text-xs py-1 px-2.5 font-semibold bg-emerald-700 hover:bg-emerald-800"
                      >
                        Confirmer
                      </button>
                    )}
                    <button
                      onClick={() => handleOpenDecisionModal(item)}
                      className="btn-outline text-xs py-1 px-2.5 font-semibold text-navy hover:bg-navy-light"
                    >
                      Saisir décision
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Saisie de Décision d'Entretien */}
      <Modal
        isOpen={decisionModalOpen}
        onClose={() => setDecisionModalOpen(false)}
        title={`Décision d'entretien - ${selectedInterview?.candidatNom || ''}`}
      >
        <div className="space-y-4 text-xs">
          <div>
            <p className="font-bold text-navy">Formation :</p>
            <p className="text-muted">{selectedInterview?.formationTitre}</p>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">
              Avis du jury d’entretien (POST /interviews/{'{id}'}/decision) :
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { val: 'FAVORABLE', label: '✓ Favorable (Admis)' },
                { val: 'EN_DELIBERATION', label: 'En délibération' },
                { val: 'DEFAVORABLE', label: '✗ Défavorable' }
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setDecisionType(opt.val as any)}
                  className={`p-2.5 rounded-lg border text-center font-bold transition-colors ${
                    decisionType === opt.val
                      ? 'bg-navy text-white border-navy shadow-sm'
                      : 'bg-canvas text-ink border-line hover:bg-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-ink mb-1">
              Commentaires & Observations de l'examinateur :
            </label>
            <textarea
              rows={4}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Indiquez les points forts, la motivation, le niveau de langue et la recommandation finale..."
              className="input text-xs resize-none"
            />
          </div>

          <div className="pt-3 border-t border-line flex justify-end gap-2">
            <button
              onClick={() => setDecisionModalOpen(false)}
              className="btn-outline text-xs py-2 px-4"
            >
              Annuler
            </button>
            <button
              onClick={handleSaveDecision}
              className="btn-primary text-xs py-2 px-5 font-bold"
            >
              Enregistrer la décision d'entretien →
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
