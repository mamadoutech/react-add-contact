# Backend – API Carnet d'adresses

API web ASP.NET Core (.NET 10) qui gère un **carnet d'adresses** : créer, lire, modifier et
supprimer des contacts stockés dans **PostgreSQL**. Elle renvoie du JSON, consommé par un front
**React**.

> Ce dossier fait partie du dépôt qui regroupe le front et le back. Le lancement de l'ensemble
> est décrit dans le [README principal](../README.md), le front dans [frontend/](../frontend/README.md).

---

## 1. Prérequis

| Outil | Version | Remarque |
|---|---|---|
| SDK .NET | **10.0** (10.0.404 installé) | `dotnet --list-sdks` |
| Visual Studio | **2026** (18.x) | VS 2022 **ne peut pas** compiler du .NET 10 (erreur NETSDK1045) |
| PostgreSQL | 18 (service `postgresql-x64-18`) | port 5432 |
| dotnet-ef | 10.x | `dotnet tool install -g dotnet-ef` |
| Node.js / npm | 20+ | Pour le front React (`frontend/`) |

## 2. Démarrage rapide

### 2.1 Chaîne de connexion (à faire une fois par machine)

Le mot de passe de `appsettings.json` est celui de l'auteur du projet. Chaque développeur met
**le sien** dans les *user secrets* (stockés hors du projet, jamais partagés) :

```powershell
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=CarnetAdresseDb;Username=postgres;Password=VOTRE_MOT_DE_PASSE" --project backend/CarnetAdresse
```

> Dans Visual Studio : clic droit sur le projet `CarnetAdresse` → **Gérer les secrets utilisateur**.

### 2.2 Créer / mettre à jour la base

La base contient deux groupes de tables, chacun avec ses migrations et sa table d'historique :

```powershell
dotnet ef database update --project backend/Infrastructure --startup-project backend/CarnetAdresse --context AppDbContext
```
```powershell
dotnet ef database update --project backend/CarnetAdresse --startup-project backend/CarnetAdresse --context ApplicationDbContext
```

| Contexte | Tables | Migrations | Historique |
|---|---|---|---|
| `AppDbContext` | `Contacts` | `Infrastructure/Migrations` | `__EFMigrationsHistory` |
| `ApplicationDbContext` (Identity) | `AspNetUsers`, `AspNetRoles`, … | `CarnetAdresse/Data/Migrations` | `__EFMigrationsHistory_Identity` |

Les rôles `Admin` et `User` sont créés automatiquement au démarrage de l'API.

### 2.3 Lancer l'API

- **Visual Studio** : ouvrir `CarnetAdresse.slnx` (racine du dépôt), définir `CarnetAdresse` comme
  projet de démarrage, profil `http`, puis **F5**.
- **Ligne de commande** (depuis la racine du dépôt) : `dotnet run --project backend/CarnetAdresse --launch-profile http`

| URL | Contenu |
|---|---|
| http://localhost:5164/swagger | Interface Swagger pour tester l'API |
| http://localhost:5164/openapi/v1.json | Description OpenAPI |
| http://localhost:5164/api/Contacts | Endpoint des contacts (connexion requise) |

> **Tester dans Swagger** : appeler `POST /api/Authenticate/login`, copier la valeur `accessToken`
> de la réponse, cliquer sur **Authorize** en haut de la page et la coller. Les appels aux
> contacts sont alors autorisés.

---

## 3. Architecture (Clean / Onion Architecture)

Chaque couche ne dépend que des couches plus au centre.

```
 Front React ──HTTP/JSON──► CarnetAdresse (API)
                              │  ContactsController [Authorize]
                              │  AuthenticateController + TokenService (JWT, Identity)
                              │  ExceptionHandlingMiddleware (erreurs → JSON ProblemDetails)
                              ▼
                            Application
                              │  ContactService (normalisation, unicité, mapping)
                              │  DTOs + AutoMapper
                              ▼
                            Domain  ◄──implémente── Infrastructure
                              Contact, BaseEntity       AppDbContext (EF Core + Npgsql)
                              IUnitOfWork,              UnitOfWork, GenericRepository,
                              IGenericRepository        ContactRepository, Migrations
                                                              │
                                                              ▼
                                                        PostgreSQL (CarnetAdresseDb)
```

| Projet | Rôle |
|---|---|
| `Domain` | Entités (`Contact`, `BaseEntity`), exceptions métier, contrats des dépôts. Aucune dépendance technique. |
| `Application` | Logique métier (`ContactService`), DTO, profils AutoMapper. |
| `Infrastructure` | Accès aux données : `AppDbContext`, dépôts, Unit of Work, migrations EF Core. |
| `CarnetAdresse` | API web : contrôleurs, middleware, configuration (JWT, CORS, Identity). **Projet à lancer.** |
| `../frontend` | Front React (Vite, TypeScript) qui consomme l'API. |

### Règles métier

- **Chaque utilisateur a son propre carnet** : il ne voit, ne modifie et ne supprime que ses
  contacts. Le contact d'un autre utilisateur répond `404`, comme s'il n'existait pas.
- Les 4 champs (`nomPrenom`, `email`, `telephone`, `localization`) sont **obligatoires**.
- L'email est mis en minuscules et les espaces autour des valeurs sont supprimés.
- L'email et le téléphone doivent être **uniques dans le carnet de l'utilisateur**, parmi les
  contacts non supprimés. Deux utilisateurs peuvent enregistrer la même personne.
- La suppression est **logique** : le contact reçoit `IsDeleted = true` et disparaît des lectures,
  mais reste en base.

---

## 4. Contrat de l'API

### 4.1 Authentification (`/api/Authenticate`)

Principe : la **connexion** renvoie deux jetons.
- Le **jeton d'accès** (JWT, valable `JWT:TokenValidityInMinutes` = 15 min) est envoyé à chaque
  requête dans l'en-tête `Authorization: Bearer <accessToken>`.
- Le **jeton de rafraîchissement** (valable `JWT:RefreshTokenValidityInDays` = 7 jours, stocké en
  base sur l'utilisateur) permet d'obtenir une nouvelle paire de jetons quand le jeton d'accès a
  expiré, sans redemander le mot de passe. Il ne sert qu'**une fois** : chaque rafraîchissement le
  remplace. Après 7 jours, il faut se reconnecter.

| Méthode | URL | Corps | Réponses |
|---|---|---|---|
| POST | `/api/Authenticate/register` | `{ username, email, password }` | `201` · `400` (mot de passe trop faible…) · `409` (nom ou email déjà pris) |
| POST | `/api/Authenticate/login` | `{ username, password }` | `200` jetons · `401` |
| POST | `/api/Authenticate/refresh-token` | `{ accessToken, refreshToken }` | `200` nouveaux jetons · `401` (session expirée) |
| POST | `/api/Authenticate/revoke` | – (jeton requis) | `204` : déconnexion, le jeton de rafraîchissement est invalidé |
| GET | `/api/Authenticate/me` | – (jeton requis) | `200` `{ username, email, roles }` |

Réponse de `login` et `refresh-token` :
```json
{
  "accessToken": "eyJhbGciOi…",
  "refreshToken": "q3Vx…",
  "expiration": "2026-12-16T16:05:00Z",
  "username": "awa.diop",
  "roles": ["User"]
}
```

Mot de passe (règles par défaut d'ASP.NET Identity) : 6 caractères minimum, avec au moins une
minuscule, une majuscule, un chiffre et un caractère spécial. Chaque inscription reçoit le rôle
`User`.

### 4.2 Contacts (`/api/Contacts`)

**Toutes les routes exigent un jeton d'accès valide**, sinon l'API répond `401` (corps vide).
Elles ne portent que sur les contacts de l'utilisateur connecté.

| Méthode | URL | Corps | Réponses |
|---|---|---|---|
| GET | `/api/Contacts` | – | `200` liste |
| GET | `/api/Contacts/{id}` | – | `200` contact · `404` |
| POST | `/api/Contacts` | `ContactInput` | `201` contact créé · `400` · `409` |
| PUT | `/api/Contacts/{id}` | `ContactInput` | `200` · `400` · `404` · `409` |
| DELETE | `/api/Contacts/{id}` | – | `204` · `404` |

**ContactInput** (POST / PUT) :
```json
{ "nomPrenom": "Awa Diop", "email": "awa@test.sn", "telephone": "770000001", "localization": "Dakar" }
```

**Contact** (réponse) : le même objet avec un `id` en plus.

### Formats d'erreur

| Cas | Statut | Exemple |
|---|---|---|
| Champ manquant | 400 | `{ "status": 400, "errors": { "NomPrenom": ["The NomPrenom field is required."] } }` |
| Doublon détecté par le service | 400 | `{ "title": "Données invalides", "status": 400, "detail": "Un contact avec l'email '...' existe déjà." }` |
| Doublon détecté par la base (requêtes simultanées) | 409 | `{ "title": "Conflit", "status": 409, "detail": "Un contact avec cet email ou ce téléphone existe déjà." }` |
| Contact introuvable | 404 | `{ "title": "Ressource introuvable", "status": 404, "detail": "..." }` |
| Jeton absent, invalide ou expiré | 401 | corps vide |
| Identifiants incorrects | 401 | `{ "title": "Connexion refusée", "status": 401, "detail": "Nom d'utilisateur ou mot de passe incorrect." }` |
| Erreur inattendue | 500 | `{ "title": "Erreur serveur", "status": 500, "detail": "..." }` |

---

## 5. Consommer l'API depuis React

Le front est dans [`frontend/`](../frontend/README.md) : connexion, inscription,
liste, recherche, ajout, modification et suppression des contacts. Il ajoute le jeton à chaque
requête et le renouvelle automatiquement. Pour le lancer, démarrer l'API (section 2.3), puis
`npm install` et `npm run dev` dans `frontend/`, et ouvrir http://localhost:5173.
Les détails ci-dessous expliquent comment il est branché sur l'API.

### CORS

L'API autorise les origines listées dans `appsettings.json` :

```json
"Cors": { "AllowedOrigins": [ "http://localhost:5173", "http://127.0.0.1:5173" ] }
```

`5173` est le port par défaut de **Vite**. Ajoutez-y l'adresse du front s'il change ou au déploiement.

### Option recommandée en développement : le proxy Vite

```js
// vite.config.ts
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:5164' } },
});
```

Le front appelle alors simplement `fetch('/api/Contacts')`.

### Exemple d'appel

```js
const res = await fetch('/api/Contacts', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`, // jeton obtenu à la connexion
  },
  body: JSON.stringify({ nomPrenom, email, telephone, localization }),
});
if (!res.ok) {
  const err = await res.json();
  // err.detail (erreur métier) ou err.errors (champs invalides)
}
```

Dans `frontend/`, ce travail (jeton, renouvellement sur `401`, erreurs) est fait une seule fois
dans [`src/api.ts`](../frontend/src/api.ts).

---

## 6. Journal des corrections (28/11/2026)

### 6.1 L'API plantait au démarrage
- **Symptôme** : `Unable to resolve service for type 'CarnetAdresse.Data.ApplicationDbContext'`.
- **Cause** : ASP.NET Identity (`AddEntityFrameworkStores<ApplicationDbContext>`) utilise
  `ApplicationDbContext`, mais ce contexte n'était jamais enregistré.
- **Correction** : `AddDbContext<ApplicationDbContext>(o => o.UseNpgsql(connectionString))` dans
  [`CarnetAdresse/Program.cs`](CarnetAdresse/Program.cs).

### 6.2 Impossible de recréer un contact supprimé (erreur 500)
- **Symptôme** : supprimer un contact, puis en créer un autre avec le même email ou téléphone,
  renvoyait `500 Erreur serveur`.
- **Cause** : la suppression est logique (`IsDeleted = true`). Le service ignorait bien les
  contacts supprimés grâce au filtre global, mais les **index uniques** PostgreSQL les prenaient
  encore en compte, et l'`INSERT` échouait.
- **Correction** : les index uniques ne portent plus que sur les lignes actives
  (`HasFilter("\"IsDeleted\" = false")`) dans
  [`ContactConfiguration.cs`](Infrastructure/Persistence/Configurations/ContactConfiguration.cs),
  avec la migration `20261128150712_FiltreUniciteSoftDelete`.
- **Vérifié** : création → suppression → recréation avec le même email = `201`.

### 6.3 Doublons simultanés renvoyés en 500
- **Cause** : deux requêtes simultanées pouvaient passer toutes les deux la vérification
  d'unicité du service ; c'est alors la base qui refusait, et l'erreur remontait en 500.
- **Correction** : le middleware
  [`ExceptionHandlingMiddleware.cs`](CarnetAdresse/Middleware/ExceptionHandlingMiddleware.cs)
  transforme la violation d'unicité PostgreSQL (code `23505`) en `409 Conflit`.
- **Vérifié** : 6 créations simultanées identiques = 1 × `201` et 5 × `409`.

### 6.4 Le front React aurait été bloqué par le navigateur (CORS)
- **Cause** : aucune politique CORS ; le navigateur bloque les appels de `localhost:5173` vers
  `localhost:5164`.
- **Correction** : politique `FrontCorsPolicy` alimentée par `Cors:AllowedOrigins` dans
  `appsettings.json`, avec `app.UseCors(...)` dans `Program.cs`.
- **Vérifié** : la requête préliminaire (`OPTIONS`) depuis `http://localhost:5173` reçoit
  `Access-Control-Allow-Origin`, contrairement à une origine non listée.

### 6.5 Authentification JWT jamais exécutée
- **Cause** : le pipeline appelait `UseAuthorization()` sans `UseAuthentication()` : les jetons
  JWT n'auraient jamais été lus.
- **Correction** : ajout de `app.UseAuthentication()` avant `app.UseAuthorization()`.
- Un message clair est aussi levé si `JWT:Secret` est absent de la configuration.

### 6.6 Configuration de l'environnement
- SDK .NET 10 installé ; Visual Studio 2026 Community (charges de travail web ASP.NET et bureau .NET) à utiliser à la place de VS 2022, incompatible avec .NET 10.
- *User secrets* initialisés pour `CarnetAdresse` (chaîne de connexion locale).
- Base `CarnetAdresseDb` créée par les migrations.

---

## 7. Authentification JWT (16/12/2026)

L'authentification était seulement configurée (modèles et paramètres JWT) : elle est maintenant
complète et testée.

| Élément | Fichier |
|---|---|
| Inscription, connexion, rafraîchissement, déconnexion, profil | [`Controllers/AuthenticateController.cs`](CarnetAdresse/Controllers/AuthenticateController.cs) |
| Création et vérification des jetons | [`Services/TokenService.cs`](CarnetAdresse/Services/TokenService.cs) |
| Tables Identity | migration `InitialIdentity` dans `CarnetAdresse/Data/Migrations` |
| Contacts protégés | `[Authorize]` sur [`ContactsController.cs`](CarnetAdresse/Controllers/ContactsController.cs) |
| Rôles `Admin` / `User` créés au démarrage, bouton « Authorize » de Swagger | [`Program.cs`](CarnetAdresse/Program.cs) |
| `ValidAudience` = `http://localhost:5173`, `ValidIssuer` = `http://localhost:5164`, jeton d'accès de 15 min (au lieu d'1) | `appsettings.json` |

**Tests réalisés sur l'API** : accès aux contacts sans jeton (`401`), inscription avec un mot de
passe faible (`400`, message en français), inscription valide (`201`), nom déjà pris (`409`),
mauvais mot de passe (`401`), connexion (`200`), contacts avec jeton (`200`/`201`), jeton falsifié
(`401`), rafraîchissement (`200`), réutilisation d'un ancien jeton de rafraîchissement (`401`),
déconnexion puis rafraîchissement (`401`).

---

## 8. Contacts privés par utilisateur (16/12/2026)

Chaque contact appartient désormais à l'utilisateur qui l'a créé.

### Comment ça marche, couche par couche

```
Requête  GET /api/Contacts   Authorization: Bearer eyJ…
   │
   ▼  [API] Le middleware JWT vérifie le jeton et remplit HttpContext.User
   │        (le jeton contient maintenant l'Id de l'utilisateur : claim NameIdentifier)
   ▼  [API] CurrentUser (implémente ICurrentUser) lit cet Id
   ▼  [Application] ContactService demande _currentUser.UserId
   │        et ne cherche que les contacts dont OwnerId == UserId
   ▼  [Infrastructure] EF Core : WHERE "OwnerId" = @id AND NOT "IsDeleted"
   ▼  PostgreSQL
```

| Couche | Fichier | Changement |
|---|---|---|
| Domain | [`Entity/Contact.cs`](Domain/Entity/Contact.cs) | Nouvelle propriété `OwnerId` (texte : le Domain ne dépend pas d'Identity) |
| Application | [`Interfaces/ICurrentUser.cs`](Application/Interfaces/ICurrentUser.cs) | Nouveau contrat : « donne-moi l'Id de l'utilisateur connecté » |
| Application | [`Services/ContactService.cs`](Application/Services/ContactService.cs) | Liste filtrée par propriétaire ; `OwnerId` imposé à la création ; `404` sur le contact d'un autre ; unicité vérifiée dans le carnet de l'utilisateur |
| API | [`Services/CurrentUser.cs`](CarnetAdresse/Services/CurrentUser.cs) | Implémentation de `ICurrentUser` : lit le claim `NameIdentifier` du jeton |
| API | [`Controllers/AuthenticateController.cs`](CarnetAdresse/Controllers/AuthenticateController.cs) | Ajoute l'Id de l'utilisateur (`NameIdentifier`) dans le jeton |
| API | [`Program.cs`](CarnetAdresse/Program.cs) | Enregistre `AddHttpContextAccessor()` et `ICurrentUser → CurrentUser` |
| API | [`ExceptionHandlingMiddleware.cs`](CarnetAdresse/Middleware/ExceptionHandlingMiddleware.cs) | `UnauthorizedAccessException` → `401` (jeton sans identifiant) |
| Infrastructure | [`ContactConfiguration.cs`](Infrastructure/Persistence/Configurations/ContactConfiguration.cs) | Colonne `OwnerId` obligatoire ; index uniques `(OwnerId, Email)` et `(OwnerId, Telephone)` |
| Infrastructure | migration `ContactsParUtilisateur` | Ajoute la colonne et remplace les index |

Le contrôleur `ContactsController` et le front React **n'ont pas changé** : le contrôle se fait dans
la couche Application, à partir du jeton, et le client n'envoie jamais `OwnerId`.

### Tests réalisés (deux comptes, alice et bob)

| Scénario | Résultat |
|---|---|
| Alice crée un contact | `201` |
| Alice liste ses contacts / Bob liste les siens | 1 contact / liste vide |
| Bob lit, modifie ou supprime le contact d'Alice | `404` dans les trois cas, contact d'Alice intact |
| Bob crée un contact avec le même email et le même téléphone | `201` (autre carnet) |
| Alice crée un doublon dans son propre carnet | `400` |
| Connexion d'Alice dans le front | seul son contact s'affiche |

> Les contacts créés **avant** cette migration reçoivent un `OwnerId` vide et ne sont plus visibles
> par personne. La base était vide ici ; ailleurs, il faudrait les attribuer à un utilisateur.

---

### Validation des données (18/12/2026)

`CreateContactDTO` (et donc `UpdateContactDTO`) porte des attributs `[Required]`,
`[MaxLength]` et `[EmailAddress]`, alignés sur les colonnes de la base (nom 160, e-mail 80,
téléphone 20, localisation 120). Grâce à `[ApiController]`, une donnée invalide est refusée
avant d'atteindre le service, avec un `400` qui liste les erreurs par champ, en français.

Avant cette correction (d'après le code, sans attribut sur le DTO), un texte trop long envoyé
sans passer par le formulaire (Swagger, Postman) atteignait PostgreSQL, qui le refusait :
l'API répondait par une erreur `500` générique. Le format de l'e-mail n'était pas vérifié côté
serveur.

Tests réalisés après la correction :

| Requête `POST` / `PUT` | Réponse |
|---|---|
| E-mail de 98 caractères | `400` « L'adresse e-mail ne doit pas dépasser 80 caractères. » |
| Téléphone de 25 caractères | `400` « Le téléphone ne doit pas dépasser 20 caractères. » |
| E-mail sans `@` | `400` « L'adresse e-mail n'est pas valide. » |
| Champs vides ou manquants | `400`, un message français par champ |
| Modification avec un e-mail trop long | `400` |
| Contact valide | `201` (e-mail mis en minuscules) |

---

## 9. Reste à faire / limites connues

- **Rôle `Admin` non utilisé** : il est créé, mais aucune route ne lui est réservée et aucun compte
  ne le reçoit automatiquement.
- **Secret JWT dans `appsettings.json`** : acceptable en cours ; en production, le mettre dans les
  *user secrets* ou une variable d'environnement, et en générer un nouveau.
- **AutoMapper 16.2.0** : avertissement de vulnérabilité connue (NU1903) et licence commerciale
  requise en production (tolérée en développement).
- Avertissements de nullabilité (CS8618) sur `Contact` et les DTO : sans effet à l'exécution.
