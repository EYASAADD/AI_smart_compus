import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { register } from '../services/auth'
import { createStoreApplication } from '../services/store'

export default function Register() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const formationId = searchParams.get('formationId')

  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setErr('')
    const d = new FormData(e.currentTarget)
    const pw = String(d.get('password'))
    const confirm = String(d.get('confirm'))
    const prenom = String(d.get('prenom')).trim()
    const nom = String(d.get('nom')).trim()
    const email = String(d.get('email')).trim()

    if (pw !== confirm) {
      return setErr('Les deux mots de passe ne correspondent pas.')
    }
    if (pw.length < 8) {
      return setErr('Le mot de passe doit comporter au moins 8 caractères.')
    }

    setLoading(true)
    try {
      await register({ prenom, nom, email, password: pw })

      // If a formation was specified in URL, automatically initialize candidature
      if (formationId) {
        createStoreApplication({
          candidatNom: nom,
          candidatPrenom: prenom,
          candidatEmail: email,
          formationId: Number(formationId),
          statut: 'BROUILLON'
        })
      }

      navigate('/espace-candidat')
    } catch (x) {
      setErr((x as Error).message || 'Erreur lors de la création du compte.')
    } finally {
      setLoading(false)
    }
  }

  const InputField = ({
    name,
    label,
    type = 'text',
    placeholder,
    autoComplete
  }: {
    name: string
    label: string
    type?: string
    placeholder: string
    autoComplete?: string
  }) => (
    <label className="block text-xs font-semibold text-ink">
      {label}
      <input
        name={name}
        type={type}
        required
        autoComplete={autoComplete}
        className="input mt-1 font-normal text-sm"
        placeholder={placeholder}
      />
    </label>
  )

  return (
    <AuthLayout>
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold text-navy">Créez votre compte candidat</h1>
        <p className="text-sm text-muted">Un portail unique pour postuler aux cursus de l’IIT et de l’ISB.</p>
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <InputField name="prenom" label="Prénom *" placeholder="Ex: Amira" autoComplete="given-name" />
          <InputField name="nom" label="Nom *" placeholder="Ex: Ben Ali" autoComplete="family-name" />
        </div>

        <InputField
          name="email"
          label="Adresse e-mail *"
          type="email"
          placeholder="votre.email@exemple.com"
          autoComplete="email"
        />

        <div>
          <InputField
            name="password"
            label="Mot de passe *"
            type="password"
            placeholder="8 caractères minimum"
            autoComplete="new-password"
          />
          <p className="mt-1 text-[11px] text-muted">
            Conseil : incluez des lettres, des chiffres et au moins un symbole pour sécuriser votre dossier.
          </p>
        </div>

        <InputField
          name="confirm"
          label="Confirmer le mot de passe *"
          type="password"
          placeholder="Ressaisissez votre mot de passe"
          autoComplete="new-password"
        />

        <label className="flex items-start gap-2 text-xs text-muted cursor-pointer">
          <input type="checkbox" required className="mt-0.5 accent-navy h-4 w-4 rounded" />
          <span>
            J'accepte les conditions d'utilisation et la politique de protection des données de l'Université Privée Nord-Américaine (NAU).
          </span>
        </label>

        {err && (
          <div role="alert" className="p-3 rounded bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {err}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-gold w-full py-2.5 text-xs font-bold shadow"
        >
          {loading ? 'Création de votre espace...' : 'Créer mon compte candidat →'}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-muted">
        Vous possédez déjà un compte ?{' '}
        <Link to="/connexion" className="font-bold text-navy hover:underline">
          Se connecter
        </Link>
      </p>
    </AuthLayout>
  )
}
