# Carnet d'adresses — front React + API ASP.NET Core

Application de carnet d'adresses : chaque utilisateur crée un compte, se connecte (JWT) et gère
**ses propres** contacts. Le front et le back sont dans ce même dépôt.

```
.
├── CarnetAdresse.slnx        Solution Visual Studio (à ouvrir)
├── CarnetAdresse.slnLaunch   Profil « API + Front React » (lance les deux d'un coup)
├── backend/                  API ASP.NET Core .NET 10 (architecture en oignon)
│   ├── Domain/               Entités, exceptions, interfaces des dépôts
│   ├── Application/          Règles métier, DTO, AutoMapper
│   ├── Infrastructure/       EF Core + PostgreSQL, dépôts, migrations
│   └── CarnetAdresse/        Contrôleurs, JWT, Identity, CORS  ← projet à lancer
├── frontend/                 React 19 + TypeScript + Vite
└── docs/                     Cours et présentation du projet (PDF)
```

## 1. Prérequis

| Outil | Version |
|---|---|
| Visual Studio | **2026** avec la charge « Développement web et ASP.NET » (VS 2022 ne gère pas .NET 10) |
| SDK .NET | 10 |
| Node.js | 20 ou plus |
| PostgreSQL | 16 ou plus, démarré sur le port 5432 |
| dotnet-ef | `dotnet tool install -g dotnet-ef` |

## 2. Première installation (une fois par machine)

Toutes les commandes se lancent depuis la racine du dépôt.

**a. Mot de passe PostgreSQL.** Chacun met le sien dans les *user secrets* (hors du dépôt, jamais
commité) :

```powershell
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=CarnetAdresseDb;Username=postgres;Password=VOTRE_MOT_DE_PASSE" --project backend/CarnetAdresse
```

**b. Créer la base** (deux contextes : les contacts, puis les comptes Identity) :

```powershell
dotnet ef database update --project backend/Infrastructure --startup-project backend/CarnetAdresse --context AppDbContext
```

```powershell
dotnet ef database update --project backend/CarnetAdresse --startup-project backend/CarnetAdresse --context ApplicationDbContext
```

**c. Dépendances du front** (Visual Studio le fait aussi tout seul au premier chargement) :

```powershell
npm --prefix frontend install
```

## 3. Lancer

### Avec Visual Studio 2026

1. Ouvrir **`CarnetAdresse.slnx`**.
2. Dans la barre d'outils, choisir le profil **« API + Front React »**, puis **F5**.
3. Le front s'ouvre sur http://localhost:5173 (l'API tourne sur http://localhost:5164).
4. Créer un compte dans l'onglet « Créer un compte ».

### Sans Visual Studio (deux terminaux)

```powershell
dotnet run --project backend/CarnetAdresse --launch-profile http
```

```powershell
npm --prefix frontend run dev
```

Swagger (tester l'API seule) : http://localhost:5164/swagger

## 4. En cas de problème

| Symptôme | Cause probable | Solution |
|---|---|---|
| « Impossible de joindre l'API » | API arrêtée ou PostgreSQL arrêté | Lancer l'API, démarrer le service PostgreSQL |
| `password authentication failed` | Mauvais mot de passe PostgreSQL | Refaire l'étape 2a |
| `relation "Contacts" does not exist` | Base non créée | Refaire l'étape 2b |
| Port 5173 déjà utilisé | Un autre `npm run dev` tourne | Fermer l'autre terminal |

## 5. Documentation

- [backend/README.md](backend/README.md) : architecture, sécurité JWT, règles métier, corrections.
- [frontend/README.md](frontend/README.md) : organisation du code React, flux de connexion.
- [docs/](docs/) : cours complet sur le projet (PDF).

> Les valeurs de `backend/CarnetAdresse/appsettings.json` (mot de passe par défaut, clé JWT)
> servent uniquement au développement local. En production, elles doivent être remplacées par
> des secrets.
