import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import Modal from '../../components/ui/Modal'
import {
  getStoreCampaigns,
  updateStoreCampaign,
  subscribeToStore
} from '../../services/store'
import type { Campaign, Tone } from '../../types'
import { useToast } from '../../components/ui/Toast'
import { IconCalendar } from '../../components/ui/Icons'

const STATUS_TONES: Record<string, Tone> = {
  OUVERTE: 'green',
  A_VENIR: 'orange',
  CLOTUREE: 'gray'
}

export default function AdminCampaigns() {
  const { showToast } = useToast()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({
    nom: '',
    anneeUniversitaire: '2028-2029',
    dateOuverture: '2028-03-01',
    dateCloture: '2028-08-31'
  })

  useEffect(() => {
    const refresh = () => {
      setCampaigns(getStoreCampaigns())
    }
    refresh()
    const unsub = subscribeToStore(refresh)
    return () => unsub()
  }, [])

  const handleToggleStatus = (c: Campaign) => {
    const nextStatus = c.statut === 'OUVERTE' ? 'CLOTUREE' : 'OUVERTE'
    updateStoreCampaign({ ...c, statut: nextStatus })
    showToast(`Statut de la campagne « ${c.nom} » mis à jour : ${nextStatus}`, 'success')
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.nom) return

    const newCamp: Campaign = {
      id: `cmp-${Date.now()}`,
      nom: form.nom,
      anneeUniversitaire: form.anneeUniversitaire,
      dateOuverture: form.dateOuverture,
      dateCloture: form.dateCloture,
      statut: 'A_VENIR',
      candidaturesCount: 0
    }

    const next = [...campaigns, newCamp]
    localStorage.setItem('smartcampus_campaigns_v2', JSON.stringify(next))
    setCampaigns(next)
    setModalOpen(false)
    setForm({
      nom: '',
      anneeUniversitaire: '2028-2029',
      dateOuverture: '2028-03-01',
      dateCloture: '2028-08-31'
    })
    showToast(`Nouvelle campagne « ${newCamp.nom} » créée avec succès !`, 'success')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
            <Link to="/administration" className="hover:underline">Administration</Link> / Campagnes d’admission
          </nav>
          <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy flex items-center gap-2">
            <IconCalendar size={28} className="text-navy" />
            <span>Gestion des Campagnes d’Admission</span>
          </h1>
          <p className="mt-1 text-xs text-muted">
            Configurez les sessions d’admissions, les dates de recevabilité et la fermeture des guichets numériques.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="btn-primary text-xs py-2 px-4 font-bold shadow-sm"
        >
          + Créer une nouvelle campagne
        </button>
      </div>

      {/* Liste des campagnes */}
      <section className="card p-5 space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] uppercase text-muted border-b border-line bg-canvas/40">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Nom de la campagne</th>
                <th className="py-2.5 px-3 font-semibold">Année univ.</th>
                <th className="py-2.5 px-3 font-semibold">Période d'ouverture</th>
                <th className="py-2.5 px-3 font-semibold">Dossiers reçus</th>
                <th className="py-2.5 px-3 font-semibold">Statut</th>
                <th className="py-2.5 px-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {campaigns.map((c) => (
                <tr key={c.id} className="hover:bg-canvas/50 transition-colors">
                  <td className="py-3 px-3">
                    <p className="font-bold text-navy">{c.nom}</p>
                    <p className="text-[10px] text-muted">ID: {c.id}</p>
                  </td>
                  <td className="px-3 font-medium text-navy">{c.anneeUniversitaire}</td>
                  <td className="px-3 text-muted">
                    du {c.dateOuverture} au {c.dateCloture}
                  </td>
                  <td className="px-3 font-bold text-navy">
                    {c.candidaturesCount} candidatures
                  </td>
                  <td className="px-3">
                    <Badge tone={STATUS_TONES[c.statut] || 'gray'}>
                      {c.statut === 'OUVERTE' ? '● En cours' : c.statut === 'A_VENIR' ? 'À venir' : 'Clôturée'}
                    </Badge>
                  </td>
                  <td className="px-3 text-right">
                    <button
                      onClick={() => handleToggleStatus(c)}
                      className="btn-outline text-xs py-1 px-3 font-semibold text-navy hover:bg-navy-light"
                    >
                      {c.statut === 'OUVERTE' ? 'Clôturer la session' : 'Ouvrir les inscriptions'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Création */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Ouvrir une nouvelle campagne d'admission"
      >
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <label className="block font-semibold text-ink">
            Intitulé de la campagne *
            <input
              required
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
              className="input mt-1"
              placeholder="Ex: Campagne Rentrée 2028-2029"
            />
          </label>

          <label className="block font-semibold text-ink">
            Année Universitaire *
            <input
              required
              value={form.anneeUniversitaire}
              onChange={(e) => setForm({ ...form, anneeUniversitaire: e.target.value })}
              className="input mt-1"
              placeholder="2028-2029"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block font-semibold text-ink">
              Date d'ouverture *
              <input
                type="date"
                required
                value={form.dateOuverture}
                onChange={(e) => setForm({ ...form, dateOuverture: e.target.value })}
                className="input mt-1"
              />
            </label>
            <label className="block font-semibold text-ink">
              Date de clôture *
              <input
                type="date"
                required
                value={form.dateCloture}
                onChange={(e) => setForm({ ...form, dateCloture: e.target.value })}
                className="input mt-1"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-line flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-outline text-xs py-2 px-4"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="btn-primary text-xs py-2 px-5 font-bold"
            >
              Enregistrer la campagne →
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
