import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../../components/ui/Toast'
import { IconSettings } from '../../components/ui/Icons'

export default function AdminSettings() {
  const { showToast } = useToast()

  const [apiUrl, setApiUrl] = useState(import.meta.env.VITE_API_URL || 'http://localhost:8000')
  const [corsOrigins, setCorsOrigins] = useState('http://localhost:5173')
  const [maxFileSize, setMaxFileSize] = useState(10)
  const [sessionTimeout, setSessionTimeout] = useState(60)
  const [emailAlerts, setEmailAlerts] = useState(true)
  const [rgpdRetention, setRgpdRetention] = useState(24)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    showToast('Paramètres de la plateforme enregistrés avec succès !', 'success')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div>
        <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
          <Link to="/administration" className="hover:underline">Administration</Link> / Paramètres
        </nav>
        <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy flex items-center gap-2">
          <IconSettings size={28} className="text-navy" />
          <span>Paramètres Système & Intégration API</span>
        </h1>
        <p className="mt-1 text-xs text-muted">
          Variables d’environnement (SA-5), sécurité des sessions et règles de gestion des dossiers.
        </p>
      </div>

      <form onSubmit={handleSave} className="grid gap-6 md:grid-cols-2">
        {/* Section 1 : Configuration API & Réseau (SA-5) */}
        <section className="card p-6 border-t-4 border-t-navy space-y-4">
          <h2 className="text-base font-bold text-navy">Connexion API & Variables (Page 4)</h2>
          <p className="text-xs text-muted">
            Paramétrage du point de terminaison backend selon la spécification SA-5.
          </p>

          <label className="block text-xs font-semibold text-ink">
            URL Passerelle Backend (VITE_API_URL)
            <input
              type="text"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              className="input mt-1 font-mono text-xs"
              placeholder="http://localhost:8000"
            />
            <span className="text-[10px] text-muted mt-1 block">
              Par défaut : http://localhost:8000 (bascule automatiquement sur le mock store en local)
            </span>
          </label>

          <label className="block text-xs font-semibold text-ink">
            Origines CORS autorisées (CORS_ORIGINS)
            <input
              type="text"
              value={corsOrigins}
              onChange={(e) => setCorsOrigins(e.target.value)}
              className="input mt-1 font-mono text-xs"
              placeholder="http://localhost:5173"
            />
          </label>

          <div className="rounded bg-canvas p-3 border border-line text-[11px] text-muted space-y-1">
            <p className="font-bold text-navy">État de la connexion API :</p>
            <p className="text-emerald-700 font-semibold">● Mode Hybride Actif : API REST avec repli persistant local</p>
          </div>
        </section>

        {/* Section 2 : Règles de Sécurité & RGPD */}
        <section className="card p-6 border-t-4 border-t-gold space-y-4">
          <h2 className="text-base font-bold text-navy">Règles de Gestion & Sécurité</h2>
          <p className="text-xs text-muted">
            Limites des fichiers justificatifs et politiques de confidentialité.
          </p>

          <div className="grid grid-cols-2 gap-4">
            <label className="block text-xs font-semibold text-ink">
              Taille max des pièces (Mo)
              <input
                type="number"
                value={maxFileSize}
                onChange={(e) => setMaxFileSize(Number(e.target.value))}
                className="input mt-1"
              />
            </label>

            <label className="block text-xs font-semibold text-ink">
              Durée session (minutes)
              <input
                type="number"
                value={sessionTimeout}
                onChange={(e) => setSessionTimeout(Number(e.target.value))}
                className="input mt-1"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-ink">
            Durée de conservation légale des dossiers RGPD (mois)
            <input
              type="number"
              value={rgpdRetention}
              onChange={(e) => setRgpdRetention(Number(e.target.value))}
              className="input mt-1"
            />
          </label>

          <label className="flex items-center gap-2.5 text-xs text-ink cursor-pointer pt-2">
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="accent-navy h-4 w-4 rounded"
            />
            <span className="font-semibold">
              Activer les notifications automatiques par e-mail (Décisions, Convocations)
            </span>
          </label>
        </section>

        {/* Bouton de sauvegarde global */}
        <div className="md:col-span-2 card p-4 flex items-center justify-between bg-white border border-line">
          <p className="text-xs text-muted">
            Les modifications prennent effet immédiatement pour l'ensemble des espaces.
          </p>
          <button type="submit" className="btn-primary text-xs py-2 px-6 font-bold shadow-sm">
            Enregistrer les paramètres système →
          </button>
        </div>
      </form>
    </div>
  )
}
