
import { useState, useEffect } from 'react'
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom'
import Logo from './Logo'
import AssistantOrb from './AssistantOrb'
import { useMyApplication, interviewVisible } from '../hooks/useMyApplication'
import { getUser, logout, ROLE_LABELS, getCurrentRole } from '../services/auth'
import {
  IconDashboard,
  IconFolder,
  IconDocument,
  IconBot,
  IconMessage,
  IconCalendar,
  IconGraduationCap,
  IconChart,
  IconUsers,
  IconBuilding,
  IconSettings,
  IconLogOut,
  IconMenu,
  IconClose,
  IconBell
} from './ui/Icons'

export type Space = 'candidat' | 'admissions' | 'admin'

interface NavItem {
  to: string
  label: string
  icon: (props: { size?: number }) => JSX.Element
  end?: boolean
}

const CONFIG: Record<
  Space,
  {
    sub: string
    title: string
    defaultUser: [string, string]
    help: string
    nav: NavItem[]
  }
> = {
  candidat: {
    sub: 'ESPACE CANDIDAT',
    title: 'Espace Candidat',
    defaultUser: ['Amira Ben Ali', 'Candidat'],
    help: 'Service admissions : (+216) 74 46 50 20',
    nav: [
      { to: '/espace-candidat', label: 'Tableau de bord', icon: IconDashboard, end: true },
      { to: '/espace-candidat/candidature', label: 'Ma candidature', icon: IconFolder },
      { to: '/espace-candidat/documents', label: 'Mes documents', icon: IconDocument },
      { to: '/espace-candidat/entretien', label: 'Mon entretien', icon: IconCalendar },
      { to: '/espace-candidat/orientation', label: 'Orientation IA', icon: IconBot },
      { to: '/espace-candidat/messagerie', label: 'Messagerie', icon: IconMessage }
    ]
  },
  admissions: {
    sub: 'SERVICE DES ADMISSIONS',
    title: 'Gestion des Admissions',
    defaultUser: ['Sarra Mansour', 'Responsable admissions'],
    help: 'Support technique : support@nau.tn',
    nav: [
      { to: '/service-admissions', label: 'Tableau de bord', icon: IconDashboard, end: true },
      { to: '/service-admissions/candidatures', label: 'Candidatures', icon: IconFolder },
      { to: '/service-admissions/entretiens', label: 'Entretiens & Décisions', icon: IconCalendar },
      { to: '/service-admissions/formations', label: 'Catalogue Formations', icon: IconGraduationCap },
      { to: '/service-admissions/messagerie', label: 'Messagerie', icon: IconMessage },
      { to: '/service-admissions/rapports', label: 'Rapports & Stats', icon: IconChart }
    ]
  },
  admin: {
    sub: 'ADMINISTRATION GÉNÉRALE',
    title: 'Administration de la plateforme',
    defaultUser: ['Karim Trabelsi', 'Administrateur'],
    help: 'Supervision technique NAU',
    nav: [
      { to: '/administration', label: "Vue d'ensemble", icon: IconDashboard, end: true },
      { to: '/administration/utilisateurs', label: 'Utilisateurs & Clés', icon: IconUsers },
      { to: '/administration/etablissements', label: 'Établissements IIT & ISB', icon: IconBuilding },
      { to: '/administration/campagnes', label: 'Campagnes d’admission', icon: IconCalendar },
      { to: '/administration/rapports', label: 'Rapports globaux', icon: IconChart },
      { to: '/administration/parametres', label: 'Paramètres système', icon: IconSettings }
    ]
  }
}

export default function AppShell({ space }: { space: Space }) {
  const navigate = useNavigate()
  const [mobileSidebar, setMobileSidebar] = useState(false)
  const [userData, setUserData] = useState(getUser())
  const c = CONFIG[space]
  const { app } = useMyApplication(space === 'candidat')

// Menu candidat : entretien visible seulement après transmission du dossier,
// Orientation IA remplacée par la boule assistante
const navItems = c.nav.filter((item) => {
  if (space !== 'candidat') return true
  if (item.to.endsWith('/orientation')) return false
  
  if (item.to.endsWith('/entretien')) return interviewVisible(app)
  return true
})

  useEffect(() => {
    const handleAuth = () => {
      setUserData(getUser())
    }

    window.addEventListener('auth_user_change', handleAuth)

    return () => window.removeEventListener('auth_user_change', handleAuth)
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/connexion')
  }

  const role = getCurrentRole()
  const fullName = userData
    ? `${userData.prenom} ${userData.nom}`.trim()
    : c.defaultUser[0]

  const roleLabel = ROLE_LABELS[role] || c.defaultUser[1]

  const SidebarContent = () => (
    <div className="flex h-full flex-col p-4 bg-white">
      <div className="flex items-center justify-between pb-3 border-b border-line">
        <Link to="/" className="leading-tight">
          <span className="block text-sm font-bold text-navy">SmartCampus AI</span>
          <span className="block text-[10px] text-muted">{c.sub}</span>
        </Link>

        <button
          onClick={() => setMobileSidebar(false)}
          className="md:hidden p-1 text-muted hover:text-ink"
          aria-label="Fermer le menu"
        >
          <IconClose size={18} />
        </button>
      </div>

      <div className="mt-4 flex items-center gap-2 border-b border-line pb-3">
        <Logo name="iit" className="h-6" />
        <Logo name="isb" className="h-6" />
      </div>

      <div className="mt-4 px-2 py-2 rounded-lg bg-canvas border border-line/60">
        <p className="text-xs font-bold text-navy truncate">{fullName}</p>
        <span className="mt-0.5 inline-block text-[10px] font-semibold text-gold-dark bg-gold/10 px-2 py-0.5 rounded">
          {roleLabel}
        </span>
      </div>

      <nav className="mt-5 space-y-1" aria-label="Navigation de l'espace">
        {navItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileSidebar(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-navy text-white shadow-sm font-semibold'
                    : 'text-ink/80 hover:bg-canvas hover:text-navy'
                }`
              }
            >
              <Icon size={16} />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="mt-auto space-y-3 pt-6">
        <div className="rounded-lg bg-navy-light/60 border border-navy/10 p-3 text-xs">
          <p className="font-bold text-navy">Besoin d'aide ?</p>
          <p className="mt-1 text-[11px] text-navy/80">{c.help}</p>
          <Link
            to="/contact"
            className="mt-2 inline-block text-[10px] font-semibold text-navy hover:underline"
          >
            Formulaire d'assistance →
          </Link>
        </div>

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-xs font-medium text-muted hover:bg-red-50 hover:text-red-700 transition-colors"
        >
          <IconLogOut size={14} />
          <span>Déconnexion</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-white md:flex">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileSidebar && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-navy-dark/40 backdrop-blur-sm"
            onClick={() => setMobileSidebar(false)}
          />
          <div className="relative z-50 w-72 max-w-[85vw] h-full shadow-2xl animate-fadeIn">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main content area */}
      <div className="min-w-0 flex-1 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-white px-4 md:px-6 py-3 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebar(true)}
              className="md:hidden p-1.5 rounded-md border border-line text-navy hover:bg-canvas"
              aria-label="Ouvrir la navigation"
            >
              <IconMenu size={18} />
            </button>

            <span className="text-xs font-semibold text-muted hidden sm:inline">
              {c.title}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 border-l border-line pl-3">
              <span
                className="rounded-full bg-navy-light p-1.5 text-navy"
                title="Notifications"
              >
                <IconBell size={14} />
              </span>

              <div className="text-right leading-tight hidden sm:block">
                <p className="font-bold text-xs text-navy">{fullName}</p>
                <p className="text-[10px] text-muted">{roleLabel}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Content body */}
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
          {space === 'candidat' && <AssistantOrb app={app} />}
    </div>
  )
}