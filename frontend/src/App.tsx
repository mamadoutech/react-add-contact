import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ContactRound,
  LoaderCircle,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { contactsApi } from './api'
import { useAuth } from './auth/authContext'
import { ContactForm } from './ContactForm'
import type { Contact, ContactPayload } from './types'
import './App.css'

type ModalState =
  | { kind: 'create' }
  | { kind: 'edit'; contact: Contact }
  | { kind: 'details'; contact: Contact }
  | { kind: 'loading-details' }
  | null

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase() ?? '')
    .join('')
}

function App() {
  const { user, logout } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<ModalState>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [contactToDelete, setContactToDelete] = useState<Contact | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const loadContacts = useCallback(async () => {
    try {
      const result = await contactsApi.list()
      setContacts(result)
      setLoadError(null)
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'Une erreur est survenue.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    contactsApi
      .list()
      .then((result) => {
        if (active) setContacts(result)
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : 'Une erreur est survenue.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(null), 3600)
    return () => window.clearTimeout(timeout)
  }, [notice])

  useEffect(() => {
    function handleSearchShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleSearchShortcut)
    return () => window.removeEventListener('keydown', handleSearchShortcut)
  }, [])

  const filteredContacts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return contacts
      .filter((contact) =>
        [
          contact.nomPrenom,
          contact.email,
          contact.telephone,
          contact.localization,
        ].some((value) => value.toLocaleLowerCase().includes(query)),
      )
      .sort((a, b) => a.nomPrenom.localeCompare(b.nomPrenom, 'fr'))
  }, [contacts, search])

  const locationCount = useMemo(
    () => new Set(contacts.map((contact) => contact.localization.trim().toLocaleLowerCase())).size,
    [contacts],
  )

  async function openDetails(contact: Contact) {
    setFormError(null)
    setLoadError(null)
    setModal({ kind: 'loading-details' })
    try {
      const currentContact = await contactsApi.get(contact.id)
      setModal({ kind: 'details', contact: currentContact })
    } catch (error) {
      setModal(null)
      setLoadError(
        error instanceof Error ? error.message : 'Impossible de charger le contact.',
      )
    }
  }

  function openCreate() {
    setFormError(null)
    setModal({ kind: 'create' })
  }

  function refreshContacts() {
    setLoading(true)
    setLoadError(null)
    void loadContacts()
  }

  function openEdit(contact: Contact) {
    setFormError(null)
    setModal({ kind: 'edit', contact })
  }

  async function saveContact(payload: ContactPayload) {
    if (!modal || (modal.kind !== 'create' && modal.kind !== 'edit')) return

    setSubmitting(true)
    setFormError(null)
    try {
      if (modal.kind === 'create') {
        const created = await contactsApi.create(payload)
        setContacts((current) => [...current, created])
        setNotice('Le contact a bien été ajouté.')
      } else {
        const updated = await contactsApi.update(modal.contact.id, payload)
        setContacts((current) =>
          current.map((contact) => (contact.id === updated.id ? updated : contact)),
        )
        setNotice('Les modifications ont été enregistrées.')
      }
      setModal(null)
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Impossible d’enregistrer le contact.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function deleteContact() {
    if (!contactToDelete) return

    setDeletingId(contactToDelete.id)
    setLoadError(null)
    try {
      await contactsApi.remove(contactToDelete.id)
      setContacts((current) =>
        current.filter((contact) => contact.id !== contactToDelete.id),
      )
      setNotice(`${contactToDelete.nomPrenom} a été supprimé du carnet.`)
      setContactToDelete(null)
      if (modal?.kind === 'details' && modal.contact.id === contactToDelete.id) {
        setModal(null)
      }
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'Impossible de supprimer le contact.',
      )
    } finally {
      setDeletingId(null)
    }
  }

  const formContact = modal?.kind === 'edit' ? modal.contact : undefined
  const formOpen = modal?.kind === 'create' || modal?.kind === 'edit'

  return (
    <div className="app-shell">
      <header className="topbar">
        <a aria-label="Carnet, accueil" className="brand" href="/">
          <span className="brand-mark">
            <ContactRound aria-hidden="true" size={21} strokeWidth={2.2} />
          </span>
          <span className="brand-name">carnet<span>.</span></span>
        </a>
        <div className="user-menu">
          <span className="user-chip" title="Utilisateur connecté">
            <span className="user-avatar" aria-hidden="true">{initials(user?.username ?? '')}</span>
            <span className="user-chip-name">{user?.username}</span>
          </span>
          <button
            className="button button-quiet"
            disabled={loggingOut}
            onClick={() => {
              setLoggingOut(true)
              void logout()
            }}
          >
            <LogOut aria-hidden="true" size={15} />
            Se déconnecter
          </button>
        </div>
      </header>

      <main className="main-content">
        <section className="welcome-row">
          <div>

            <h1>Votre carnet d’adresses</h1>
            <p className="page-intro">
              Tous vos contacts, soigneusement réunis au même endroit.
            </p>
          </div>
          <button className="button button-primary add-button" onClick={openCreate}>
            <Plus aria-hidden="true" size={18} />
            Ajouter un contact
          </button>
        </section>

        <section aria-label="Aperçu du carnet" className="summary-grid">
          <article className="summary-card summary-primary">
            <div className="summary-icon"><Users aria-hidden="true" size={19} /></div>
            <div>
              <p>Dans votre carnet</p>
              <strong>{loading ? '—' : contacts.length}</strong>
              <span>{contacts.length === 1 ? 'contact enregistré' : 'contacts enregistrés'}</span>
            </div>
            <div aria-hidden="true" className="summary-decoration">
              <span /><span /><span />
            </div>
          </article>
          <article className="summary-card">
            <div className="summary-icon summary-icon-peach"><MapPin aria-hidden="true" size={19} /></div>
            <div>
              <p>Vos lieux</p>
              <strong>{loading ? '—' : locationCount}</strong>
              <span>{locationCount === 1 ? 'localisation' : 'localisations'}</span>
            </div>
          </article>
          <article className="summary-card summary-tip">
            <div className="tip-sparkle">✳</div>
            <div>
              <p>Un carnet à jour</p>
              <strong>Un lien à la fois.</strong>
              <span>Ajoutez ou actualisez vos coordonnées quand vous le souhaitez.</span>
            </div>
          </article>
        </section>

        <section aria-labelledby="contacts-title" className="directory-section">
          <div className="directory-heading">
            <div>
              <div className="section-title-row">
                <h2 id="contacts-title">Tous les contacts</h2>
                <span className="count-pill">{contacts.length}</span>
              </div>
              <p className="section-subtitle">
                Retrouvez rapidement les informations que vous cherchez.
              </p>
            </div>
            <button
              aria-label="Actualiser les contacts"
              className="button button-icon"
              disabled={loading}
              onClick={refreshContacts}
              title="Actualiser"
            >
              <RefreshCw aria-hidden="true" className={loading ? 'spin' : ''} size={17} />
            </button>
          </div>

          <div className="search-bar">
            <Search aria-hidden="true" size={18} />
            <input
              aria-label="Rechercher un contact"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher par nom, e-mail, téléphone ou ville…"
              ref={searchInputRef}
              type="search"
              value={search}
            />
            {search && (
              <button
                aria-label="Effacer la recherche"
                className="search-clear"
                onClick={() => setSearch('')}
              >
                <X aria-hidden="true" size={16} />
              </button>
            )}
            <span className="search-shortcut">⌘ K</span>
          </div>

          {loadError && (
            <div className="error-banner" role="alert">
              <AlertCircle aria-hidden="true" size={19} />
              <span>{loadError}</span>
              <button className="button button-small" onClick={refreshContacts}>
                Réessayer
              </button>
            </div>
          )}

          <div className="directory-card">
            <div className="table-scroll">
              <table className="contacts-table">
                <thead>
                  <tr>
                    <th scope="col">Contact</th>
                    <th scope="col">Coordonnées</th>
                    <th scope="col">Localisation</th>
                    <th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: 4 }, (_, index) => (
                      <tr className="skeleton-row" key={`skeleton-${index}`}>
                        <td><span className="skeleton skeleton-person" /></td>
                        <td><span className="skeleton skeleton-info" /></td>
                        <td><span className="skeleton skeleton-info short" /></td>
                        <td />
                      </tr>
                    ))
                  ) : filteredContacts.length ? (
                    filteredContacts.map((contact, index) => (
                      <tr key={contact.id}>
                        <td>
                          <button
                            className="contact-identity"
                            onClick={() => void openDetails(contact)}
                          >
                            <span className={`avatar avatar-${index % 5}`}>{initials(contact.nomPrenom)}</span>
                            <span className="identity-copy">
                              <strong>{contact.nomPrenom}</strong>
                              <span className="contact-id">Contact #{contact.id}</span>
                            </span>
                            <ArrowUpRight aria-hidden="true" className="identity-link" size={15} />
                          </button>
                        </td>
                        <td>
                          <div className="contact-lines">
                            <a href={`mailto:${contact.email}`} onClick={(event) => event.stopPropagation()}>
                              <Mail aria-hidden="true" size={14} />{contact.email}
                            </a>
                            <a href={`tel:${contact.telephone}`} onClick={(event) => event.stopPropagation()}>
                              <Phone aria-hidden="true" size={14} />{contact.telephone}
                            </a>
                          </div>
                        </td>
                        <td>
                          <span className="location-value">
                            <MapPin aria-hidden="true" size={15} />
                            {contact.localization}
                          </span>
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              aria-label={`Modifier ${contact.nomPrenom}`}
                              className="button button-icon row-action"
                              onClick={() => openEdit(contact)}
                              title="Modifier"
                            >
                              <Pencil aria-hidden="true" size={16} />
                            </button>
                            <button
                              aria-label={`Supprimer ${contact.nomPrenom}`}
                              className="button button-icon row-action row-action-delete"
                              onClick={() => setContactToDelete(contact)}
                              title="Supprimer"
                            >
                              <Trash2 aria-hidden="true" size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="empty-cell" colSpan={4}>
                        <div className="empty-state">
                          <span className="empty-icon">
                            {search ? <Search aria-hidden="true" size={22} /> : <Users aria-hidden="true" size={22} />}
                          </span>
                          <h3>{search ? 'Aucun résultat trouvé' : 'Votre carnet est encore vide'}</h3>
                          <p>
                            {search
                              ? 'Essayez avec un autre nom, une adresse e-mail ou une ville.'
                              : 'Ajoutez votre premier contact pour commencer à créer votre carnet.'}
                          </p>
                          {search ? (
                            <button className="button button-quiet" onClick={() => setSearch('')}>
                              Effacer la recherche
                            </button>
                          ) : (
                            <button className="button button-primary" onClick={openCreate}>
                              <Plus aria-hidden="true" size={17} />
                              Ajouter un contact
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>
                {search
                  ? `${filteredContacts.length} résultat${filteredContacts.length === 1 ? '' : 's'} sur ${contacts.length}`
                  : `${contacts.length} contact${contacts.length === 1 ? '' : 's'} au total`}
              </span>
              <span className="sync-label"><span className="status-dot" />Synchronisé avec votre API</span>
            </div>
          </div>
        </section>

        <footer className="page-footer">
          <span>Un petit carnet, de grandes histoires.</span>
          <span>FAIT POUR GARDER LE LIEN <span aria-hidden="true">♥</span></span>
        </footer>
      </main>

      {formOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !submitting) setModal(null)
        }}>
          <section aria-labelledby="form-title" aria-modal="true" className="modal-card" role="dialog">
            <div className="modal-header">
              <div className="modal-heading-icon"><ContactRound aria-hidden="true" size={20} /></div>
              <div>
                <p className="eyebrow">{formContact ? 'METTRE À JOUR' : 'NOUVELLE RENCONTRE'}</p>
                <h2 id="form-title">{formContact ? 'Modifier le contact' : 'Ajouter un contact'}</h2>
              </div>
              <button
                aria-label="Fermer"
                className="button button-icon modal-close"
                disabled={submitting}
                onClick={() => setModal(null)}
              >
                <X aria-hidden="true" size={18} />
              </button>
            </div>
            <p className="modal-intro">
              {formContact
                ? 'Gardez ses coordonnées à jour.'
                : 'Ajoutez ses coordonnées pour le retrouver facilement.'}
            </p>
            <ContactForm
              contact={formContact}
              error={formError}
              onCancel={() => setModal(null)}
              onSubmit={(payload) => void saveContact(payload)}
              submitting={submitting}
            />
          </section>
        </div>
      )}

      {modal?.kind === 'loading-details' && (
        <div className="modal-backdrop">
          <section aria-label="Chargement du contact" aria-modal="true" className="modal-card loading-modal" role="dialog">
            <LoaderCircle aria-hidden="true" className="spin" size={30} />
            <span>Chargement de la fiche…</span>
          </section>
        </div>
      )}

      {modal?.kind === 'details' && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setModal(null)
        }}>
          <section aria-labelledby="details-title" aria-modal="true" className="modal-card details-modal" role="dialog">
            <div className="details-banner">
              <button
                aria-label="Fermer"
                className="button button-icon modal-close"
                onClick={() => setModal(null)}
              >
                <X aria-hidden="true" size={18} />
              </button>
              <span className="details-avatar">{initials(modal.contact.nomPrenom)}</span>
              <p className="eyebrow">FICHE CONTACT · #{modal.contact.id}</p>
              <h2 id="details-title">{modal.contact.nomPrenom}</h2>
              <span className="details-location"><MapPin aria-hidden="true" size={15} />{modal.contact.localization}</span>
            </div>
            <div className="details-info-list">
              <a className="details-info" href={`mailto:${modal.contact.email}`}>
                <span className="details-info-icon"><Mail aria-hidden="true" size={17} /></span>
                <span><small>ADRESSE E-MAIL</small><strong>{modal.contact.email}</strong></span>
                <ArrowUpRight aria-hidden="true" className="details-arrow" size={16} />
              </a>
              <a className="details-info" href={`tel:${modal.contact.telephone}`}>
                <span className="details-info-icon peach"><Phone aria-hidden="true" size={17} /></span>
                <span><small>TÉLÉPHONE</small><strong>{modal.contact.telephone}</strong></span>
                <ArrowUpRight aria-hidden="true" className="details-arrow" size={16} />
              </a>
            </div>
            <div className="modal-actions details-actions">
              <button
                className="button button-quiet"
                onClick={() => {
                  setContactToDelete(modal.contact)
                }}
              >
                <Trash2 aria-hidden="true" size={16} /> Supprimer
              </button>
              <button className="button button-primary" onClick={() => openEdit(modal.contact)}>
                <Pencil aria-hidden="true" size={16} /> Modifier la fiche
              </button>
            </div>
          </section>
        </div>
      )}

      {contactToDelete && (
        <div className="modal-backdrop confirm-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && deletingId === null) setContactToDelete(null)
        }}>
          <section aria-labelledby="delete-title" aria-modal="true" className="modal-card confirm-modal" role="alertdialog">
            <button
              aria-label="Fermer"
              className="button button-icon modal-close"
              disabled={deletingId !== null}
              onClick={() => setContactToDelete(null)}
            >
              <X aria-hidden="true" size={18} />
            </button>
            <span className="delete-icon"><Trash2 aria-hidden="true" size={21} /></span>
            <h2 id="delete-title">Supprimer ce contact ?</h2>
            <p>
              <strong>{contactToDelete.nomPrenom}</strong> sera retiré de votre carnet. Cette action est irréversible.
            </p>
            {loadError && <div className="form-error" role="alert">{loadError}</div>}
            <div className="modal-actions">
              <button
                className="button button-quiet"
                disabled={deletingId !== null}
                onClick={() => setContactToDelete(null)}
              >
                Garder le contact
              </button>
              <button
                className="button button-danger"
                disabled={deletingId !== null}
                onClick={() => void deleteContact()}
              >
                {deletingId === contactToDelete.id ? <LoaderCircle className="spin" size={17} /> : <Trash2 aria-hidden="true" size={16} />}
                Supprimer
              </button>
            </div>
          </section>
        </div>
      )}

      {notice && (
        <div className="toast" role="status">
          <span className="toast-check"><Check aria-hidden="true" size={15} /></span>
          {notice}
          <button aria-label="Fermer la notification" onClick={() => setNotice(null)}>
            <X aria-hidden="true" size={15} />
          </button>
        </div>
      )}
    </div>
  )
}

export default App
