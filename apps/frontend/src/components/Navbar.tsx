import { useState, useEffect } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import Logo from './Logo'

import { getCurrentSpace, HOME, logout, getUser } from '../services/auth'
import { IconMenu, IconClose, IconLogOut } from './ui/Icons'

const links = [
  { to: '/', label: 'Accueil' },
  { to: '/formations', label: 'Nos formations' },
  { to: '/admissions', label: 'Admissions' },
  { to: '/a-propos', label: 'À propos' },
  { to: '/contact', label: 'Contact' }
]

export default function Navbar() {
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [hasToken, setHasToken] = useState(!!localStorage.getItem('token'))
  const user = getUser()

  useEffect(() => {
    const handleAuth = () => {
      setHasToken(!!localStorage.getItem('token'))
    }
    window.addEventListener('auth_user_change', handleAuth)
    return () => window.removeEventListener('auth_user_change', handleAuth)
  }, [])

  const handleLogout = async () => {
    await logout()
    setHasToken(false)
    navigate('/')
  }

  const space = getCurrentSpace()
  const spaceHome = HOME[space]

  return (
    <header className="sticky top-0 z-30 border-b-2 border-gold bg-white/95 backdrop-blur shadow-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-4">
          <Link to="/" className="leading-tight flex items-center gap-2">
            <div>
              <span className="block text-base font-bold text-navy tracking-tight">SmartCampus AI</span>
              <span className="block text-[10px] text-muted font-medium">Admissions IIT & ISB</span>
            </div>
          </Link>
          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-line">
            <Logo name="iit" className="h-7" />
            <Logo name="isb" className="h-7" />
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm" aria-label="Navigation principale">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                isActive
                  ? 'font-bold text-navy border-b-2 border-navy py-1'
                  : 'text-ink/80 hover:text-navy transition-colors py-1'
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        {/* Actions & Role Switcher */}
        {/* Actions */}
<div className="flex items-center gap-2">
  {hasToken ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link to={spaceHome} className="btn-primary text-xs py-1.5 px-3">
                Mon Espace
              </Link>
              <button
                onClick={handleLogout}
                className="btn-outline text-xs py-1.5 px-2 text-muted hover:text-red-600"
                title="Déconnexion"
              >
                <IconLogOut size={14} />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/connexion" className="btn-outline text-xs py-1.5 px-3">
                Connexion
              </Link>
              <Link to="/inscription" className="btn-gold text-xs py-1.5 px-3">
                Postuler
              </Link>
            </div>
          )}

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-1.5 rounded-md border border-line text-navy hover:bg-canvas"
            aria-label="Menu principal"
          >
            {mobileOpen ? <IconClose size={20} /> : <IconMenu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-line bg-white px-4 py-4 space-y-3 shadow-lg animate-fadeIn">
          <nav className="flex flex-col space-y-2 text-sm font-medium">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-md ${
                    isActive ? 'bg-navy-light font-bold text-navy' : 'text-ink hover:bg-canvas'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-line pt-3 flex flex-col gap-2">
            {hasToken ? (
              <>
                <Link
                  to={spaceHome}
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full text-center text-xs py-2"
                >
                  Accéder à mon espace ({user?.prenom || 'Connecté'})
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false)
                    handleLogout()
                  }}
                  className="btn-outline w-full text-center text-xs py-2 text-red-600 hover:bg-red-50"
                >
                  Déconnexion
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/connexion"
                  onClick={() => setMobileOpen(false)}
                  className="btn-outline w-full text-center text-xs py-2"
                >
                  Connexion
                </Link>
                <Link
                  to="/inscription"
                  onClick={() => setMobileOpen(false)}
                  className="btn-gold w-full text-center text-xs py-2"
                >
                  Postuler maintenant
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
