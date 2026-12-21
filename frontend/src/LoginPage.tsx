import { useState, type FormEvent } from 'react'
import { ContactRound, KeyRound, LoaderCircle, Mail, UserRound } from 'lucide-react'
import { useAuth } from './auth/authContext'

type Mode = 'login' | 'register'

// Règles de mot de passe d'ASP.NET Identity (configuration par défaut du backend)
const passwordRules = [
  { label: '6 caractères minimum', test: (p: string) => p.length >= 6 },
  { label: 'une majuscule', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'une minuscule', test: (p: string) => /[a-z]/.test(p) },
  { label: 'un chiffre', test: (p: string) => /\d/.test(p) },
  { label: 'un caractère spécial', test: (p: string) => /[^a-zA-Z0-9]/.test(p) },
]

export function LoginPage() {
  const { login, register, sessionMessage } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function switchMode(next: Mode) {
    setMode(next)
    setError(null)
    setPassword('')
    setConfirm('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (mode === 'register') {
      if (!passwordRules.every((rule) => rule.test(password))) {
        setError('Le mot de passe ne respecte pas toutes les règles.')
        return
      }
      if (password !== confirm) {
        setError('Les deux mots de passe ne correspondent pas.')
        return
      }
    }

    setSubmitting(true)
    try {
      if (mode === 'login') await login(username.trim(), password)
      else await register(username.trim(), email.trim(), password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.')
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <section aria-labelledby="auth-title" className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark">
            <ContactRound aria-hidden="true" size={21} strokeWidth={2.2} />
          </span>
          <span className="brand-name">carnet<span>.</span></span>
        </div>

        <h1 id="auth-title">
          {mode === 'login' ? 'Bon retour parmi nous' : 'Créer votre carnet'}
        </h1>
        <p className="auth-intro">
          {mode === 'login'
            ? 'Connectez-vous pour retrouver vos contacts.'
            : 'Votre carnet est personnel : vous seul voyez vos contacts.'}
        </p>

        <div aria-label="Choix du formulaire" className="auth-tabs" role="tablist">
          <button
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'active' : ''}
            onClick={() => switchMode('login')}
            role="tab"
            type="button"
          >
            Connexion
          </button>
          <button
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'active' : ''}
            onClick={() => switchMode('register')}
            role="tab"
            type="button"
          >
            Créer un compte
          </button>
        </div>

        {sessionMessage && mode === 'login' && !error && (
          <div className="auth-info" role="status">{sessionMessage}</div>
        )}

        <form className="contact-form" onSubmit={(event) => void handleSubmit(event)}>
          <label className="form-field">
            <span>Nom d’utilisateur</span>
            <span className="input-wrap">
              <UserRound aria-hidden="true" size={17} />
              <input
                autoComplete="username"
                autoFocus
                name="username"
                onChange={(event) => setUsername(event.target.value)}
                required
                value={username}
              />
            </span>
          </label>

          {mode === 'register' && (
            <label className="form-field">
              <span>Adresse e-mail</span>
              <span className="input-wrap">
                <Mail aria-hidden="true" size={17} />
                <input
                  autoComplete="email"
                  name="email"
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  type="email"
                  value={email}
                />
              </span>
            </label>
          )}

          <label className="form-field">
            <span>Mot de passe</span>
            <span className="input-wrap">
              <KeyRound aria-hidden="true" size={17} />
              <input
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </span>
          </label>

          {mode === 'register' && (
            <>
              <ul aria-label="Règles du mot de passe" className="password-rules">
                {passwordRules.map((rule) => (
                  <li className={rule.test(password) ? 'ok' : ''} key={rule.label}>
                    {rule.label}
                  </li>
                ))}
              </ul>
              <label className="form-field">
                <span>Confirmer le mot de passe</span>
                <span className="input-wrap">
                  <KeyRound aria-hidden="true" size={17} />
                  <input
                    autoComplete="new-password"
                    name="confirm"
                    onChange={(event) => setConfirm(event.target.value)}
                    required
                    type="password"
                    value={confirm}
                  />
                </span>
              </label>
            </>
          )}

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <button className="button button-primary auth-submit" disabled={submitting} type="submit">
            {submitting && <LoaderCircle className="spin" size={17} />}
            {mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
          </button>
        </form>
      </section>
    </div>
  )
}
