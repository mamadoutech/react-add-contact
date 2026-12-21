CARNET - FRONTEND
==================

Application web de gestion de carnet d'adresses. Le frontend est realise avec
React 19, TypeScript et Vite, puis communique avec l'API CarnetAdresse a travers
les routes /api/contacts.


FONCTIONNALITES
---------------

- Affichage de tous les contacts dans une liste triee par nom et prenom.
- Recherche en temps reel par nom/prenom, adresse e-mail, telephone ou ville.
- Raccourci clavier Commande+K ou Controle+K pour placer le curseur dans la recherche.
- Effacement rapide de la recherche.
- Affichage des statistiques du carnet : nombre de contacts et nombre de lieux distincts.
- Actualisation des contacts depuis l'API.
- Ajout d'un contact avec les informations suivantes :
  * Nom et prenom
  * Adresse e-mail
  * Telephone
  * Ville ou localisation
- Consultation d'une fiche detaillee pour chaque contact.
- Modification d'un contact existant.
- Suppression d'un contact apres confirmation.
- Liens de courrier electronique et telephonique directement depuis la liste ou la fiche.
- Etats de chargement, listes vides, resultats sans correspondance et erreurs API.
- Notifications temporaires apres la creation, la modification ou la suppression.
- Formulaires avec validation HTML (champs obligatoires et formats e-mail/tel).
- Interface responsive adaptee aux grands et petits ecrans.


TECHNOLOGIES
------------

- React 19
- TypeScript
- Vite
- lucide-react pour les icones
- API REST via l'API Fetch du navigateur


PREREQUIS
---------

- Node.js avec npm
- API CarnetAdresse accessible
- Backend configure avec une base PostgreSQL disponible


INSTALLATION
------------

1. Ouvrir un terminal dans le dossier du frontend :

   cd /Users/Apple/Downloads/carnet-adresse-frontend

2. Installer les dependances :

   npm install


CONFIGURATION DE L'API
----------------------

Par defaut, Vite redirige les requetes commencant par /api vers :

   http://localhost:5164

Pour utiliser une autre adresse backend, creer un fichier .env.local a la racine
du frontend avec la variable suivante :

   VITE_API_PROXY_TARGET=http://localhost:6000

Le serveur frontend doit etre redemarre apres toute modification du fichier
.env.local.


LANCEMENT EN DEVELOPPEMENT
--------------------------

1. Demarrer l'API backend dans son terminal. Depuis le dossier parent habituel :

   cd /Users/Apple/Downloads/DITI2026
   dotnet run --project CarnetAdresse/CarnetAdresse.csproj --launch-profile http

2. Demarrer le frontend dans un autre terminal :

   cd /Users/Apple/Downloads/carnet-adresse-frontend
   npm run dev

3. Ouvrir l'adresse affichee par Vite. Par defaut :

   http://localhost:5173

Le backend doit etre accessible sur le port configure dans Vite (5164 par
defaut). La base PostgreSQL utilisee par le backend doit egalement fonctionner.


CONSTRUCTION POUR LA PRODUCTION
--------------------------------

Construire l'application :

   npm run build

Les fichiers de production sont generes dans le dossier dist/.

Previsualiser localement la construction :

   npm run preview


COMMANDES DISPONIBLES
---------------------

   npm run dev      Lance le serveur de developpement Vite
   npm run build    Verifie TypeScript puis construit dist/
   npm run lint     Lance le linter oxlint
   npm run preview  Lance un serveur local pour la construction


ROUTES API UTILISEES
--------------------

- GET    /api/contacts       Liste tous les contacts
- GET    /api/contacts/{id}  Recupere un contact
- POST   /api/contacts       Cree un contact
- PUT    /api/contacts/{id}  Modifie un contact
- DELETE /api/contacts/{id}  Supprime un contact


UTILISATION
-----------

Ajouter un contact :
1. Cliquer sur "Ajouter un contact".
2. Renseigner tous les champs.
3. Cliquer sur "Creer le contact".

Rechercher un contact :
- Saisir un nom, une adresse e-mail, un telephone ou une ville dans la barre
  de recherche.
- Effacer la recherche avec l'icone X.

Consulter une fiche :
- Cliquer sur le nom ou l'avatar d'un contact dans la liste.

Modifier un contact :
- Utiliser l'icone crayon dans la liste, ou "Modifier la fiche" depuis le detail.

Supprimer un contact :
- Utiliser l'icone corbeille dans la liste ou depuis la fiche, puis confirmer
  la suppression dans la fenetre de confirmation.


GESTION DES ERREURS
-------------------

Si l'API est indisponible, un message d'erreur est affiche. Le bouton
"Reessayer" permet de relancer le chargement. Les erreurs de validation ou
d'enregistrement renvoyees par l'API sont egalement affichees dans les
formulaires.


STRUCTURE PRINCIPALE
--------------------

src/App.tsx          Interface principale, recherche, liste et modales
src/ContactForm.tsx  Formulaire commun de creation et modification
src/api.ts           Appels HTTP vers l'API
src/types.ts         Types TypeScript des contacts
src/App.css          Styles de l'application
src/index.css        Styles globaux
src/main.tsx         Point d'entree React
vite.config.ts       Configuration Vite et proxy vers l'API
