import { useState, type FormEvent } from 'react'
import { LoaderCircle, MapPin, Mail, Phone, UserRound } from 'lucide-react'
import type { Contact, ContactPayload } from './types'

interface ContactFormProps {
  contact?: Contact
  submitting: boolean
  error: string | null
  onCancel: () => void
  onSubmit: (payload: ContactPayload) => void
}

export function ContactForm({
  contact,
  submitting,
  error,
  onCancel,
  onSubmit,
}: ContactFormProps) {
  const [values, setValues] = useState<ContactPayload>({
    nomPrenom: contact?.nomPrenom ?? '',
    email: contact?.email ?? '',
    telephone: contact?.telephone ?? '',
    localization: contact?.localization ?? '',
  })

  function updateField(field: keyof ContactPayload, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit({
      nomPrenom: values.nomPrenom.trim(),
      email: values.email.trim(),
      telephone: values.telephone.trim(),
      localization: values.localization.trim(),
    })
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <label className="form-field">
        <span>Nom et prénom</span>
        <span className="input-wrap">
          <UserRound aria-hidden="true" size={17} />
          <input
            autoFocus
            autoComplete="name"
            maxLength={160}
            name="nomPrenom"
            onChange={(event) => updateField('nomPrenom', event.target.value)}
            placeholder="Ex. Camille Martin"
            required
            value={values.nomPrenom}
          />
        </span>
      </label>

      <label className="form-field">
        <span>Adresse e-mail</span>
        <span className="input-wrap">
          <Mail aria-hidden="true" size={17} />
          <input
            autoComplete="email"
            maxLength={80}
            name="email"
            onChange={(event) => updateField('email', event.target.value)}
            placeholder="camille@exemple.fr"
            required
            type="email"
            value={values.email}
          />
        </span>
      </label>

      <div className="form-grid">
        <label className="form-field">
          <span>Téléphone</span>
          <span className="input-wrap">
            <Phone aria-hidden="true" size={17} />
            <input
              autoComplete="tel"
              maxLength={20}
              name="telephone"
              onChange={(event) => updateField('telephone', event.target.value)}
              placeholder="+33 6 12 34 56 78"
              required
              type="tel"
              value={values.telephone}
            />
          </span>
        </label>

        <label className="form-field">
          <span>Ville ou localisation</span>
          <span className="input-wrap">
            <MapPin aria-hidden="true" size={17} />
            <input
              autoComplete="address-level2"
              maxLength={120}
              name="localization"
              onChange={(event) =>
                updateField('localization', event.target.value)
              }
              placeholder="Ex. Lyon"
              required
              value={values.localization}
            />
          </span>
        </label>
      </div>

      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}

      <div className="modal-actions">
        <button
          className="button button-quiet"
          disabled={submitting}
          onClick={onCancel}
          type="button"
        >
          Annuler
        </button>
        <button className="button button-primary" disabled={submitting} type="submit">
          {submitting ? (
            <LoaderCircle className="spin" size={17} />
          ) : (
            <span aria-hidden="true">✓</span>
          )}
          {contact ? 'Enregistrer' : 'Créer le contact'}
        </button>
      </div>
    </form>
  )
}
