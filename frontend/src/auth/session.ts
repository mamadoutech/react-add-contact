// Stockage de la session (jetons + utilisateur) dans le localStorage du navigateur,
// pour rester connecté après un rechargement de la page.

export interface Session {
  accessToken: string // jeton JWT court (15 min), envoyé à chaque requête
  refreshToken: string // jeton long (7 jours), sert seulement à obtenir un nouveau jeton d'accès
  expiration: string
  username: string
  roles: string[]
}

const STORAGE_KEY = 'carnet.session'

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

export function saveSession(session: Session) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // stockage indisponible (navigation privée stricte) : la session reste en mémoire
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // rien à faire
  }
}
