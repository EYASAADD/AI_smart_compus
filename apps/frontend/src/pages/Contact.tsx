import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../components/ui/Toast'
import { IconCheck } from '../components/ui/Icons'

const infos = [
  {
    label: 'Campus IIT & Siège Administratif',
    lines: ['Route de Mharza km 1,5, Sfax - Tunisie'],
    note: 'Bureaux d’admissions, scolarité et direction'
  },
  {
    label: 'Campus Technologique IIT / ISB',
    lines: ['Route de Tunis km 10, Technopole El Ons, Sfax'],
    note: 'Laboratoires de recherche R&D, FabLab & incubateur'
  },
  {
    label: 'Téléphone Standard',
    lines: ['(+216) 74 46 50 20', '(+216) 74 46 50 21'],
    href: 'tel:+21674465020'
  },
  {
    label: 'Adresses E-mail Officielles',
    lines: ['info@nau.tn (Général)', 'info@iit.tn (IIT)', 'info@isb.ens.tn (ISB)'],
    href: 'mailto:info@nau.tn'
  }
]

export default function Contact() {
  const { showToast } = useToast()
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [form, setForm] = useState({
    prenom: '',
    nom: '',
    email: '',
    telephone: '',
    sujet: 'Renseignement général',
    message: ''
  })

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitting(true)
    setTimeout(() => {
      setSubmitting(false)
      setSent(true)
      showToast('Votre message a été transmis au service des admissions !', 'success')
      setForm({
        prenom: '',
        nom: '',
        email: '',
        telephone: '',
        sujet: 'Renseignement général',
        message: ''
      })
    }, 400)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Fil d'Ariane */}
      <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
        <Link to="/" className="hover:underline">Accueil</Link> / Contact
      </nav>

      {/* Header */}
      <div className="mt-4">
        <span className="pill bg-gold/15 text-gold-dark font-bold">Nous Contacter</span>
        <h1 className="mt-2 text-3xl md:text-4xl font-extrabold text-navy">
          Une question ? Nos équipes vous répondent.
        </h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Renseignements sur les formations, conditions d'équivalence, visites de campus ou modalités financières : nous sommes à votre disposition.
        </p>
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_1.3fr]">
        {/* Coordonnées & Horaires */}
        <aside className="space-y-6">
          <div className="card h-fit border-t-4 border-t-gold p-6 space-y-5">
            <h2 className="font-bold text-navy text-base">Nos coordonnées</h2>
            <dl className="divide-y divide-line text-xs">
              {infos.map((i) => (
                <div key={i.label} className="py-3.5 first:pt-0 last:pb-0">
                  <dt className="font-bold text-navy uppercase text-[11px] tracking-wider">{i.label}</dt>
                  {i.lines.map((l) => (
                    <dd key={l} className="mt-1 font-medium text-ink">
                      {i.href ? (
                        <a href={i.href} className="hover:underline text-navy font-semibold">
                          {l}
                        </a>
                      ) : (
                        l
                      )}
                    </dd>
                  ))}
                  {i.note && <p className="text-[10px] text-muted mt-0.5">{i.note}</p>}
                </div>
              ))}
            </dl>
          </div>

          <div className="card p-5 bg-navy-light/40 border border-navy/15 text-xs text-navy space-y-2">
            <p className="font-bold">Horaires d'ouverture des guichets :</p>
            <p className="text-muted">Du Lundi au Vendredi : 08h30 – 17h00 (en continu)</p>
            <p className="text-muted">Samedi : 08h30 – 13h00</p>
          </div>
        </aside>

        {/* Formulaire de contact interactif */}
        <section className="card p-6 md:p-8 border-t-4 border-t-navy">
          <h2 className="font-bold text-navy text-lg">Envoyez-nous un message</h2>
          <p className="text-xs text-muted mt-1">
            Remplissez ce formulaire et recevez une réponse sous 24h ouvrées.
          </p>

          {sent && (
            <div className="mt-4 rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 flex items-start gap-3">
              <IconCheck size={18} className="text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Message envoyé avec succès !</p>
                <p className="mt-0.5 text-emerald-700">
                  Notre équipe des admissions a bien reçu votre demande et vous contactera par e-mail ou téléphone.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-ink">
                Prénom *
                <input
                  required
                  value={form.prenom}
                  onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                  className="input mt-1"
                  placeholder="Votre prénom"
                />
              </label>
              <label className="block text-xs font-semibold text-ink">
                Nom *
                <input
                  required
                  value={form.nom}
                  onChange={(e) => setForm({ ...form, nom: e.target.value })}
                  className="input mt-1"
                  placeholder="Votre nom"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-ink">
                Adresse e-mail *
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input mt-1"
                  placeholder="votre.email@exemple.com"
                />
              </label>
              <label className="block text-xs font-semibold text-ink">
                Téléphone *
                <input
                  type="tel"
                  required
                  value={form.telephone}
                  onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                  className="input mt-1"
                  placeholder="+216 00 000 000"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold text-ink">
              Objet de votre demande
              <select
                value={form.sujet}
                onChange={(e) => setForm({ ...form, sujet: e.target.value })}
                className="input mt-1 font-medium text-navy cursor-pointer"
              >
                <option value="Renseignement général">Renseignement général sur les admissions</option>
                <option value="Candidature IIT">Candidature à l'IIT (Ingénierie & Tech)</option>
                <option value="Candidature ISB">Candidature à l'ISB (Gestion & Finance)</option>
                <option value="Tarifs et Bourses">Tarifs, échéancier et bourses d'excellence</option>
                <option value="Équivalence de diplômes">Équivalence de diplômes étrangers</option>
              </select>
            </label>

            <label className="block text-xs font-semibold text-ink">
              Votre message détaillé *
              <textarea
                required
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="input mt-1 resize-none"
                placeholder="Précisez votre demande, votre parcours actuel et vos questions..."
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="btn-gold w-full sm:w-auto px-8 py-2.5 text-xs font-bold"
            >
              {submitting ? 'Envoi en cours...' : 'Envoyer le message →'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
