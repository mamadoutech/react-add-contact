import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authApi, setSessionExpiredHandler } from '../api'
import { AuthContext, type AuthUser } from './authContext'
import { clearSession, loadSession, saveSession } from './session'

// Fournit l'utilisateur connecté et les actions login / register / logout à toute l'application.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const session = loadSession()
    return session ? { username: session.username, roles: session.roles } : null
  })
  const [sessionMessage, setSessionMessage] = useState<string | null>(null)

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null)
      setSessionMessage('Votre session a expiré. Veuillez vous reconnecter.')
    })
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const session = await authApi.login(username, password)
    saveSession(session)
    setSessionMessage(null)
    setUser({ username: session.username, roles: session.roles })
  }, [])

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      await authApi.register(username, email, password)
      await login(username, password) // connexion automatique après l'inscription
    },
    [login],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.revoke()
    } catch {
      // même si l'API ne répond pas, on ferme la session locale
    }
    clearSession()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, sessionMessage, login, register, logout }),
    [user, sessionMessage, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
