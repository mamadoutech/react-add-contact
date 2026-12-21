import { createContext, useContext } from 'react'

export interface AuthUser {
  username: string
  roles: string[]
}

export interface AuthContextValue {
  user: AuthUser | null
  sessionMessage: string | null // ex. « Votre session a expiré », affiché sur l'écran de connexion
  login: (username: string, password: string) => Promise<void>
  register: (username: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth doit être utilisé dans <AuthProvider>.')
  return value
}
