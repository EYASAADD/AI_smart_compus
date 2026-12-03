import React, { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../components/ui/Badge'
import Modal from '../../components/ui/Modal'
import {
  getStoreUsers,
  updateStoreUser,
  deleteStoreUser,
  subscribeToStore
} from '../../services/store'
import {
  getUsers,
  createUser,
  patchUser,
  removeUser
} from '../../services/users'
import type { User, Role, Institution } from '../../types'
import { ROLE_LABELS } from '../../services/auth'
import { useToast } from '../../components/ui/Toast'
import { IconUsers, IconSearch, IconTrash } from '../../components/ui/Icons'

const ROLES: Role[] = [
  'CANDIDAT',
  'RESPONSABLE_ACADEMIQUE',
  'RESPONSABLE_ENTRETIEN',
  'DIRECTION',
  'ADMINISTRATEUR'
]

export default function AdminUsers() {
  const { showToast } = useToast()
  const [users, setUsers] = useState<User[]>([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('')
  const [modalOpen, setModalOpen] = useState(false)

  // Formulaire d'ajout
  const [form, setForm] = useState({
    prenom: '',
    nom: '',
    email: '',
    role: 'RESPONSABLE_ACADEMIQUE' as Role,
    institution: 'IIT' as Institution | 'TOUTES'
  })

  useEffect(() => {
    const refresh = () => {
      setUsers(getStoreUsers())
    }
    refresh()
    getUsers().then((res) => {
      if (res && res.length > 0) setUsers(res)
    }).catch(() => null)
    const unsub = subscribeToStore(refresh)
    return () => unsub()
  }, [])

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const matchRole = !roleFilter || u.role === roleFilter
      const text = `${u.prenom} ${u.nom} ${u.email} ${u.role}`.toLowerCase()
      const matchSearch = !search.trim() || text.includes(search.toLowerCase())
      return matchRole && matchSearch
    })
  }, [users, roleFilter, search])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.prenom || !form.nom || !form.email) return

    try {
      await createUser({
        prenom: form.prenom.trim(),
        nom: form.nom.trim(),
        email: form.email.trim(),
        role: form.role,
        institution: form.institution,
        actif: true
      })
      showToast(`Compte créé avec succès pour ${form.prenom} ${form.nom} !`, 'success')
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de la création du compte.', 'error')
    }

    setModalOpen(false)
    setForm({
      prenom: '',
      nom: '',
      email: '',
      role: 'RESPONSABLE_ACADEMIQUE',
      institution: 'IIT'
    })
  }

  const handleToggleActive = async (user: User) => {
    try {
      await patchUser(user.id, { actif: !user.actif })
      showToast(`Compte ${user.prenom} ${user.nom} ${!user.actif ? 'activé' : 'désactivé'}.`, 'info')
    } catch {
      updateStoreUser(user.id, { actif: !user.actif })
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer le compte de ${name} ?`)) {
      try {
        await removeUser(id)
        showToast(`Compte ${name} supprimé définitivement.`, 'info')
      } catch {
        deleteStoreUser(id)
      }
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <nav className="text-xs text-muted" aria-label="Fil d'Ariane">
            <Link to="/administration" className="hover:underline">Administration</Link> / Utilisateurs & Accès
          </nav>
          <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-navy flex items-center gap-2">
            <IconUsers size={28} className="text-navy" />
            <span>Gestion des comptes & Permissions (SA-5)</span>
          </h1>
          <p className="mt-1 text-xs text-muted">
            Attribuez les rôles selon la matrice des accès : Candidat, Responsable académique, Entretien, Direction et Administrateur.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="btn-primary text-xs py-2 px-4 font-bold shadow-sm"
        >
          + Créer un nouvel utilisateur
        </button>
      </div>

      {/* Barre de Recherche & Filtres */}
      <div className="card p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="relative flex-1 min-w-[240px]">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted">
            <IconSearch size={14} />
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, prénom ou e-mail..."
            className="input pl-8 text-xs py-2"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="input w-auto text-xs py-2 font-semibold text-navy cursor-pointer"
        >
          <option value="">Tous les rôles ({users.length})</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>{ROLE_LABELS[r] || r}</option>
          ))}
        </select>
      </div>

      {/* Tableau des Utilisateurs */}
      <section className="card p-5 space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] uppercase text-muted border-b border-line bg-canvas/40">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Nom complet</th>
                <th className="py-2.5 px-3 font-semibold">Adresse e-mail</th>
                <th className="py-2.5 px-3 font-semibold">Rôle attribué</th>
                <th className="py-2.5 px-3 font-semibold">Périmètre</th>
                <th className="py-2.5 px-3 font-semibold">Statut</th>
                <th className="py-2.5 px-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-canvas/50 transition-colors">
                  <td className="py-3 px-3">
                    <p className="font-bold text-navy">{u.prenom} {u.nom}</p>
                    <p className="text-[10px] text-muted">ID: {u.id}</p>
                  </td>
                  <td className="px-3 font-medium text-ink">{u.email}</td>
                  <td className="px-3">
                    <span className="pill text-[11px] font-bold bg-navy text-white">
                      {ROLE_LABELS[u.role] || u.role}
                    </span>
                  </td>
                  <td className="px-3 text-muted">
                    {u.institution === 'TOUTES' ? 'IIT & ISB (Global)' : u.institution || 'Individuel'}
                  </td>
                  <td className="px-3">
                    <button
                      onClick={() => handleToggleActive(u)}
                      className="cursor-pointer"
                      title="Cliquer pour changer le statut"
                    >
                      <Badge tone={u.actif ? 'green' : 'gray'}>
                        {u.actif ? '✓ Actif' : 'Désactivé'}
                      </Badge>
                    </button>
                  </td>
                  <td className="px-3 text-right space-x-2">
                    <button
                      onClick={() => handleToggleActive(u)}
                      className="btn-outline text-xs py-1 px-2.5 text-muted hover:text-navy"
                    >
                      {u.actif ? 'Désactiver' : 'Activer'}
                    </button>
                    <button
                      onClick={() => handleDelete(u.id, `${u.prenom} ${u.nom}`)}
                      className="btn-outline text-xs py-1 px-2 text-muted hover:text-red-600"
                      title="Supprimer définitivement"
                    >
                      <IconTrash size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!filtered.length && (
            <div className="py-12 text-center text-muted text-xs">
              Aucun utilisateur ne correspond à votre filtre.
            </div>
          )}
        </div>
      </section>

      {/* Modal Création Utilisateur */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Créer un nouveau compte utilisateur (SA-5)"
      >
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <label className="block font-semibold text-ink">
              Prénom *
              <input
                required
                value={form.prenom}
                onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                className="input mt-1"
                placeholder="Ex: Monia"
              />
            </label>
            <label className="block font-semibold text-ink">
              Nom *
              <input
                required
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                className="input mt-1"
                placeholder="Ex: Triki"
              />
            </label>
          </div>

          <label className="block font-semibold text-ink">
            Adresse e-mail professionnelle *
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input mt-1"
              placeholder="monia.triki@iit.tn"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block font-semibold text-ink">
              Rôle attribué (Matrice d'accès) *
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
                className="input mt-1 font-semibold text-navy cursor-pointer"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{ROLE_LABELS[r] || r}</option>
                ))}
              </select>
            </label>

            <label className="block font-semibold text-ink">
              Périmètre de rattachement *
              <select
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value as any })}
                className="input mt-1 font-semibold text-navy cursor-pointer"
              >
                <option value="IIT">IIT (Ingénierie & Tech)</option>
                <option value="ISB">ISB (Management & Business)</option>
                <option value="TOUTES">IIT & ISB (Global NAU)</option>
              </select>
            </label>
          </div>

          <div className="p-3 bg-navy-light/40 rounded border border-navy/15 text-[11px] text-muted">
            <p className="font-bold text-navy">Droits associés :</p>
            <p>
              {form.role === 'ADMINISTRATEUR'
                ? 'Gestion complète des comptes, supervision technique et paramètres.'
                : form.role === 'DIRECTION'
                ? 'Vision globale des statistiques et consultation des candidats.'
                : form.role === 'RESPONSABLE_ACADEMIQUE'
                ? 'Étude des dossiers académiques, consultation des candidatures de son périmètre.'
                : form.role === 'RESPONSABLE_ENTRETIEN'
                ? 'Validation des créneaux, conduite d’entretiens et saisie des décisions.'
                : 'Candidature et suivi de dossier personnel.'}
            </p>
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
              Créer le compte utilisateur →
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
