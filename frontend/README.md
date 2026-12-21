# Carnet — front React (version du groupe)

Interface React 19 + TypeScript + Vite du carnet d'adresses. Elle consomme l'API
ASP.NET Core **CarnetAdresse** (dossier [`backend/`](../backend/README.md)), protégée par JWT : chaque utilisateur
se connecte et ne voit que **ses** contacts.

> Le `readme.txt` décrit les fonctionnalités d'origine (liste, recherche, fiche, ajout,
> modification, suppression). Ce README décrit l'installation et ce qui a été ajouté le
> 18/12/2026 : la **connexion** et l'ouverture dans **Visual Studio**.

---

## 1. Lancer le projet avec Visual Studio 2026

Prérequis : Visual Studio 2026 (charge de travail « Développement web et ASP.NET »),
.NET 10, Node.js 20+, PostgreSQL démarré, base créée (voir le [README du backend](../backend/README.md)).

1. Ouvrir **`CarnetAdresse.slnx`** (racine du dépôt). L'Explorateur de solutions montre :
   - `backend` : `Domain`, `Application`, `Infrastructure`, `CarnetAdresse` (l'API) ;
   - `frontend` : `react-add-contact` (ce dossier, via `react-add-contact.esproj`).
   Au premier chargement, Visual Studio exécute `npm install` tout seul.
2. Dans la barre d'outils, choisir le profil de démarrage **« API + Front React »**
   (fichier `CarnetAdresse.slnLaunch`), puis **F5**.
   - l'API démarre sur `http://localhost:5164` ;
   - le front démarre (`npm run dev`) sur `http://localhost:5173` et le navigateur s'ouvre.
3. Créer un compte dans l'onglet « Créer un compte », puis utiliser le carnet.

Si le profil n'apparaît pas : clic droit sur la solution → *Configurer les projets de
démarrage* → *Plusieurs projets de démarrage* → `CarnetAdresse` et `react-add-contact` sur
« Démarrer ».

## 2. Lancer sans Visual Studio (terminal)

```powershell
dotnet run --project ..\backend\CarnetAdresse --launch-profile http
```

```powershell
npm install; npm run dev
```

## 3. Organisation du code

```
src/
  main.tsx            Point d'entrée : <AuthProvider> enveloppe toute l'application
  Root.tsx            Connecté → <App/> (le carnet) ; sinon → <LoginPage/>
  LoginPage.tsx       Connexion / création de compte (règles du mot de passe affichées)
  App.tsx             Le carnet : liste, recherche, fiche, modales, bouton « Se déconnecter »
  ContactForm.tsx     Formulaire commun création / modification
  api.ts              TOUS les appels HTTP : jeton, renouvellement, messages d'erreur
  types.ts            Types Contact et ContactPayload
  auth/
    session.ts        Lecture / écriture de la session dans le localStorage
    authContext.ts    Contexte React + hook useAuth()
    AuthProvider.tsx  État « utilisateur connecté », login / register / logout
react-add-contact.esproj   Projet Visual Studio (SDK JavaScript de Microsoft)
.vscode/launch.json        Navigateur ouvert par Visual Studio au démarrage
vite.config.ts             Port 5173 + proxy /api → http://localhost:5164
```

## 4. Comment la connexion fonctionne côté front

| Étape | Ce qui se passe |
|---|---|
| Connexion | `POST /api/authenticate/login` → l'API renvoie `accessToken` (15 min) et `refreshToken` (7 jours), stockés dans `localStorage` (`carnet.session`) |
| Chaque requête | `api.ts` ajoute l'en-tête `Authorization: Bearer <accessToken>` |
| Jeton expiré | l'API répond `401` → `api.ts` appelle `POST /api/authenticate/refresh-token`, enregistre les nouveaux jetons et **rejoue** la requête ; l'utilisateur ne voit rien |
| Session finie | si le renouvellement échoue (7 jours passés, jeton révoqué ou falsifié) → retour à l'écran de connexion avec « Votre session a expiré » |
| Déconnexion | `POST /api/authenticate/revoke` (le refresh token est effacé en base) puis la session locale est supprimée |

Plusieurs requêtes qui reçoivent `401` en même temps partagent **un seul** renouvellement
(promesse `refreshing`), car un refresh token ne sert qu'une fois.

## 5. Modifications apportées à la version du groupe (18/12/2026)

- Ajout de la connexion / inscription / déconnexion (fichiers `auth/`, `LoginPage.tsx`,
  `Root.tsx`, en-tête de `App.tsx`, styles en fin d'`App.css`).
- `api.ts` : jeton Bearer, renouvellement automatique, message clair si l'API est arrêtée.
- `ContactForm.tsx` : longueurs maximales alignées sur l'API (nom 160, e-mail 80, téléphone 20).
- `vite.config.ts` : port 5173 fixe (le navigateur ouvert par Visual Studio vise ce port).
- Projet Visual Studio `react-add-contact.esproj` + `.vscode/launch.json`.
- `.gitignore` : ignore `obj/`, `bin/`, `.vs/`, `*.user`, garde `.vscode/launch.json`.

## 6. Tests réalisés

| Scénario | Résultat |
|---|---|
| `npm run build` (vérification TypeScript) et `npm run lint` | OK, aucun avertissement |
| Solution compilée avec le MSBuild de Visual Studio 2026 | OK (0 erreur) |
| Création de compte → connexion automatique | OK, carnet vide affiché |
| Ajout d'un contact (e-mail mis en minuscules par l'API) | `201`, contact affiché |
| Jeton d'accès expiré (durée réduite à 1 min pour le test) | `401` → `refresh-token 200` → requête rejouée `200`, deux jetons renouvelés |
| Jeton falsifié | renouvellement refusé (`401`) → retour à la connexion avec message |
| Déconnexion | `revoke 204`, refresh token effacé en base, `localStorage` vidé |
