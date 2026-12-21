import App from './App.tsx'
import { useAuth } from './auth/authContext.ts'
import { LoginPage } from './LoginPage.tsx'

// Connecté : le carnet. Sinon : l'écran de connexion.
// key = username : changer d'utilisateur recrée App, donc aucun contact de l'ancien compte ne reste affiché.
export function Root() {
  const { user } = useAuth()
  return user ? <App key={user.username} /> : <LoginPage />
}
