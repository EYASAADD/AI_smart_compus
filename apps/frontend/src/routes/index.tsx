import { Navigate, Route, Routes, Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import Layout from '../components/Layout'
import AppShell, { type Space } from '../components/AppShell'

// Pages publiques
import Home from '../pages/Home'
import Formations from '../pages/Formations'
import FormationDetail from '../pages/FormationDetail'
import Admissions from '../pages/Admissions'
import About from '../pages/About'
import Contact from '../pages/Contact'
import Login from '../pages/Login'
import Register from '../pages/Register'

// Espace Candidat
import CandidatDashboard from '../pages/candidat/Dashboard'
import ApplicationPage from '../pages/candidat/Application'
import DocumentsPage from '../pages/candidat/Documents'
import InterviewPage from '../pages/candidat/Interview'
import OrientationPage from '../pages/candidat/Orientation'
import CandidateMessaging from '../pages/candidat/Messaging'

// Espace Admissions & Pédagogique
import AdmissionsList from '../pages/admissions/List'
import ApplicationReview from '../pages/admissions/Review'
import InterviewsManage from '../pages/admissions/InterviewsManage'
import FormationsManage from '../pages/admissions/FormationsManage'
import AdmissionsMessaging from '../pages/admissions/AdmissionsMessaging'
import AdmissionsReports from '../pages/admissions/Reports'

// Espace Administration
import AdminOverview from '../pages/admin/Overview'
import AdminUsers from '../pages/admin/Users'
import AdminInstitutions from '../pages/admin/Institutions'
import AdminCampaigns from '../pages/admin/Campaigns'
import AdminReports from '../pages/admin/AdminReports'
import AdminSettings from '../pages/admin/Settings'

// Garde d'authentification : redirige vers /connexion en l'absence de session
function Guard({ children }: { children: ReactNode }) {
  const token = localStorage.getItem('token')
  return token ? <>{children}</> : <Navigate to="/connexion" replace />
}

const shell = (s: Space) => (
  <Guard>
    <AppShell space={s} />
  </Guard>
)

function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-24 text-center px-4">
      <h1 className="text-6xl font-black text-navy">404</h1>
      <h2 className="mt-3 text-xl font-bold text-navy">Page introuvable</h2>
      <p className="mt-2 text-xs text-muted leading-relaxed">
        La page demandée n'existe pas ou a été déplacée.
      </p>
      <div className="mt-6">
        <Link to="/" className="btn-primary text-xs py-2 px-6">
          ← Retour à l'accueil
        </Link>
      </div>
    </div>
  )
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Parcours public */}
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/formations" element={<Formations />} />
        <Route path="/formations/:id" element={<FormationDetail />} />
        <Route path="/admissions" element={<Admissions />} />
        <Route path="/a-propos" element={<About />} />
        <Route path="/contact" element={<Contact />} />
      </Route>

      {/* Authentification */}
      <Route path="/connexion" element={<Login />} />
      <Route path="/inscription" element={<Register />} />

      {/* Espace Candidat */}
      <Route path="/espace-candidat" element={shell('candidat')}>
        <Route index element={<CandidatDashboard />} />
        <Route path="candidature" element={<ApplicationPage />} />
        <Route path="documents" element={<DocumentsPage />} />
        <Route path="entretien" element={<InterviewPage />} />
        <Route path="orientation" element={<OrientationPage />} />
        <Route path="messagerie" element={<CandidateMessaging />} />
        <Route path="*" element={<Navigate to="/espace-candidat" replace />} />
      </Route>

      {/* Service des Admissions */}
      <Route path="/service-admissions" element={shell('admissions')}>
        <Route index element={<AdmissionsList />} />
        <Route path="candidatures" element={<AdmissionsList />} />
        <Route path="candidatures/:id" element={<ApplicationReview />} />
        <Route path="entretiens" element={<InterviewsManage />} />
        <Route path="formations" element={<FormationsManage />} />
        <Route path="messagerie" element={<AdmissionsMessaging />} />
        <Route path="rapports" element={<AdmissionsReports />} />
        <Route path="*" element={<Navigate to="/service-admissions" replace />} />
      </Route>

      {/* Administration */}
      <Route path="/administration" element={shell('admin')}>
        <Route index element={<AdminOverview />} />
        <Route path="utilisateurs" element={<AdminUsers />} />
        <Route path="etablissements" element={<AdminInstitutions />} />
        <Route path="campagnes" element={<AdminCampaigns />} />
        <Route path="rapports" element={<AdminReports />} />
        <Route path="parametres" element={<AdminSettings />} />
        <Route path="*" element={<Navigate to="/administration" replace />} />
      </Route>

      {/* Route 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
