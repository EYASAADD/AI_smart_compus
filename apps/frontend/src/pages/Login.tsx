
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { HOME, login, getCurrentSpace, type Space } from '../services/auth'

const TABS: [Space, string][] = [
  ['candidat', 'Candidat'],
  ['admissions', 'Service Admissions'],
  ['admin', 'Administration']
]

export default function Login() {
  const navigate = useNavigate()

  const [space, setSpace] = useState<Space>('candidat')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setErr('')
    setLoading(true)

    try {
      await login({ email, password }, space)

      // La destination dépend du rôle retourné par le backend
      const userSpace = getCurrentSpace()
      navigate(HOME[userSpace], { replace: true })
    } catch (x) {
      setErr((x as Error).message || 'Erreur lors de la connexion.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-navy">
          Connexion à votre espace
        </h1>

        <p className="text-sm text-muted">
          Accédez à votre dossier ou pilotez les admissions IIT & ISB.
        </p>
      </div>

      {/* Choix de l'espace de connexion */}
      <div
        className="mt-6 grid grid-cols-3 gap-1 rounded-lg bg-canvas p-1 border border-line"
        role="tablist"
      >
        {TABS.map(([k, l]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={space === k}
            onClick={() => {
              setSpace(k)
              setErr('')
            }}
            className={`rounded-md py-2 text-xs font-semibold transition-all ${
              space === k
                ? 'bg-navy text-white shadow-sm'
                : 'text-ink/70 hover:bg-white'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {/* Formulaire de connexion */}
      <form onSubmit={submit} className="mt-5 space-y-4">
        <label className="block text-xs font-semibold text-ink">
          Adresse e-mail

          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input mt-1 font-normal"
            placeholder="exemple@iit.tn"
          />
        </label>

        <label className="block text-xs font-semibold text-ink">
          Mot de passe

          <span className="relative mt-1 block">
            <input
              name="password"
              type={show ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input font-normal pr-10"
              placeholder="••••••••••••"
            />

            <button
              type="button"
              onClick={() => setShow(!show)}
              className="absolute right-3 top-2.5 text-xs text-muted hover:text-navy"
              aria-label="Afficher ou masquer le mot de passe"
            >
              {show ? 'Masquer' : 'Afficher'}
            </button>
          </span>
        </label>

        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-muted cursor-pointer">
            <input
              type="checkbox"
              defaultChecked
              className="accent-navy"
            />
            Se souvenir de moi
          </label>

          <a
            href="#reset"
            onClick={(e) => {
              e.preventDefault()
              alert(
                "Pour réinitialiser votre mot de passe, contactez l'assistance admissions : info@nau.tn"
              )
            }}
            className="font-semibold text-navy hover:underline"
          >
            Mot de passe oublié ?
          </a>
        </div>

        {err && (
          <div
            role="alert"
            className="p-3 rounded bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
          >
            {err}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full py-2.5 text-xs font-bold"
        >
          {loading ? 'Connexion en cours...' : 'Se connecter →'}
        </button>
      </form>

      {/* Création de compte */}
      <div className="mt-6 text-center text-xs text-muted">
        <span>Vous n'avez pas encore de compte candidat ? </span>

        <Link
          to="/inscription"
          className="font-bold text-navy hover:underline"
        >
          Créer un compte
        </Link>
      </div>
    </AuthLayout>
  )
}
