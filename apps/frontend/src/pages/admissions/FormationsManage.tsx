import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Modal from '../../components/ui/Modal'
import { getStoreApplications, subscribeToStore } from '../../services/store'
import { getFormations, saveFormation } from '../../services/formations'
import type { Formation } from '../../types'
import { useToast } from '../../components/ui/Toast'

/**
 * Gestion du catalogue (service des admissions).
 * Le catalogue affiché sur le site se limite à : nom, établissement, niveau.
 * Ces informations sont lues et modifiées dans la base via l'API (GET / PATCH /formations).
 * Durée, modalité, conditions et frais ne sont pas gérés ici : l'assistant les donne à partir
 * des sources officielles.
 */
export default function FormationsManage() {
  const { showToast } = useToast()
  const [formations, setFormations] = useState<Formation[]>([])
  const [loading, setLoading] = useState(true)
  const [applications, setApplications] = useState<any[]>([])
  const [selected, setSelected] = useState<Formation | null>(null)
  const [saving, setSaving] = useState(false)

  const [editNiveau, setEditNiveau] = useState('')

  useEffect(() => {
    getFormations().then((f) => {
      setFormations(f)
      setLoading(false)
    })
    const refresh = () => setApplications(getStoreApplications())
    refresh()
    return subscribeToStore(refresh)
  }, [])

  const ouvrir = (f: Formation) => {
    setSelected(f)
    setEditNiveau(f.niveau || '')
  }

  const enregistrer = async () => {
    if (!selected) return
    setSaving(true)
    const updated: Formation = { ...selected, niveau: editNiveau.trim() }
    try {
      await saveFormation(updated)
      setFormations((list) => list.map((f) => (f.id === updated.id ? updated : f)))
      setSelected(null)
      showToast(`Formation « ${updated.titre} » mise à jour.`, 'success')
    } catch (err) {
      showToast(`Enregistrement impossible : ${(err as Error).message}`, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
          <Link to="/service-admissions" className="hover:underline">Admissions</Link> / Catalogue des formations
        </nav>
        <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy">Gestion du catalogue (SA-20)</h1>
        <p className="mt-1 text-xs text-muted">
          Informations affichées sur le site : nom, établissement et niveau. La durée, la modalité, les conditions et
          les frais sont donnés aux candidats par l'assistant, à partir des sources officielles.
        </p>
      </div>

      <section className="card p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <h2 className="text-sm font-bold text-navy uppercase tracking-wider">Formations</h2>
          <span className="text-xs text-muted font-semibold">
            {loading ? 'Chargement…' : `${formations.length} formation${formations.length > 1 ? 's' : ''}`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] uppercase text-muted border-b border-line bg-canvas/40">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Étab.</th>
                <th className="py-2.5 px-3 font-semibold">Intitulé</th>
                <th className="py-2.5 px-3 font-semibold">Niveau</th>
                <th className="py-2.5 px-3 font-semibold">Candidatures</th>
                <th className="py-2.5 px-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!loading && formations.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-muted">
                    Aucune formation dans la base (ou API indisponible).
                  </td>
                </tr>
              )}
              {formations.map((f) => (
                <tr key={f.id} className="hover:bg-canvas/50 transition-colors">
                  <td className="py-3 px-3">
                    <span className="pill font-bold bg-navy text-white text-[10px]">{f.institution}</span>
                  </td>
                  <td className="px-3 font-bold text-navy">{f.titre}</td>
                  <td className="px-3">{f.niveau || <span className="text-muted">à préciser</span>}</td>
                  <td className="px-3 font-bold text-navy">
                    {applications.filter((a) => a.formationId === f.id).length} dossiers
                  </td>
                  <td className="px-3 text-right space-x-2 whitespace-nowrap">
                    <Link
                      to={`/formations/${f.id}`}
                      target="_blank"
                      className="btn-outline text-xs py-1 px-2.5 font-semibold text-muted hover:text-navy"
                    >
                      Voir fiche
                    </Link>
                    <button onClick={() => ouvrir(f)} className="btn-primary text-xs py-1 px-3 font-semibold">
                      Modifier
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        isOpen={selected !== null}
        onClose={() => setSelected(null)}
        title={`Modifier : ${selected?.titre || ''}`}
        maxWidth="max-w-xl"
      >
        <div className="space-y-4 text-xs">
          <label htmlFor="edit-niveau" className="block font-semibold text-ink">
            Niveau
            <input
              id="edit-niveau"
              value={editNiveau}
              onChange={(e) => setEditNiveau(e.target.value)}
              className="input mt-1"
              placeholder="Licence, Cycle ingénieur, Master…"
            />
          </label>
          <div className="pt-3 border-t border-line flex justify-end gap-2">
            <button onClick={() => setSelected(null)} className="btn-outline text-xs py-2 px-4">
              Annuler
            </button>
            <button onClick={enregistrer} disabled={saving} className="btn-primary text-xs py-2 px-5 font-bold disabled:opacity-50">
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
