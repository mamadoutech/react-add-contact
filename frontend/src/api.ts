import { clearSession, loadSession, saveSession, type Session } from './auth/session'
import type { Contact, ContactPayload } from './types'

const contactsUrl = '/api/contacts'
const authUrl = '/api/authenticate'

// Appelé quand la session ne peut plus être renouvelée (refresh token expiré ou révoqué) :
// l'AuthProvider s'y abonne pour revenir à l'écran de connexion.
let onSessionExpired: () => void = () => {}
export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler
}

// Un seul renouvellement à la fois : si plusieurs requêtes reçoivent 401 en même temps,
// elles attendent toutes la même promesse au lieu de lancer plusieurs renouvellements.
let refreshing: Promise<boolean> | null = null

async function refreshTokens(): Promise<boolean> {
  const session = loadSession()
  if (!session) return false

  try {
    const response = await fetch(`${authUrl}/refresh-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
      }),
    })
    if (!response.ok) return false
    saveSession((await response.json()) as Session)
    return true
  } catch {
    return false
  }
}

interface RequestOptions extends RequestInit {
  auth?: boolean // false pour les routes publiques (login, register)
}

async function send(url: string, init: RequestOptions): Promise<Response> {
  const token = init.auth === false ? null : loadSession()?.accessToken
  try {
    return await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    })
  } catch {
    throw new Error(
      'Impossible de joindre l’API. Vérifiez que le serveur CarnetAdresse est démarré.',
    )
  }
}

async function request<T>(url: string, init: RequestOptions = {}): Promise<T> {
  let response = await send(url, init)

  // Jeton d'accès expiré : on le renouvelle une fois, puis on rejoue la requête.
  if (response.status === 401 && init.auth !== false) {
    refreshing ??= refreshTokens().finally(() => {
      refreshing = null
    })
    if (await refreshing) {
      response = await send(url, init)
    } else {
      clearSession()
      onSessionExpired()
      throw new Error('Votre session a expiré. Veuillez vous reconnecter.')
    }
  }

  if (!response.ok) {
    const body = await response.text()
    let message = `La requête a échoué (${response.status}).`

    if (response.status >= 500 && !body.trim().startsWith('{')) {
      message = 'Impossible de joindre l’API. Vérifiez que le serveur CarnetAdresse est démarré.'
    } else if (body) {
      try {
        const problem = JSON.parse(body) as {
          detail?: string
          title?: string
          errors?: Record<string, string[]>
        }
        const validationMessage = Object.values(problem.errors ?? {})
          .flat()
          .join(' ')
        message = validationMessage || problem.detail || problem.title || message
      } catch {
        message = body
      }
    }

    throw new Error(message)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export const contactsApi = {
  list: () => request<Contact[]>(contactsUrl),
  get: (id: number) => request<Contact>(`${contactsUrl}/${id}`),
  create: (contact: ContactPayload) =>
    request<Contact>(contactsUrl, {
      method: 'POST',
      body: JSON.stringify(contact),
    }),
  update: (id: number, contact: ContactPayload) =>
    request<Contact>(`${contactsUrl}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(contact),
    }),
  remove: (id: number) =>
    request<void>(`${contactsUrl}/${id}`, { method: 'DELETE' }),
}

export const authApi = {
  login: (username: string, password: string) =>
    request<Session>(`${authUrl}/login`, {
      auth: false,
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  register: (username: string, email: string, password: string) =>
    request<{ status: string; message: string }>(`${authUrl}/register`, {
      auth: false,
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    }),
  // Invalide le refresh token côté serveur (déconnexion réelle, pas seulement locale).
  revoke: () => request<void>(`${authUrl}/revoke`, { method: 'POST' }),
}
