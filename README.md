# Revieweo

Site web de critiques de séries TV, réalisé en binôme dans le cadre d'un projet web scolaire.

Les utilisateurs peuvent consulter un catalogue de séries alimenté par l'API TMDB, publier des critiques avec une note et un ou plusieurs genres, aimer ou disliker des critiques et des séries, et retrouver toutes leurs publications dans un tableau de bord personnel. Un espace administrateur permet de gérer les utilisateurs, les catégories et d'épingler les meilleures critiques.

## Stack technique

- **Backend** : Node.js, Express 5, MySQL2, bcryptjs, express-session, dotenv, express-rate-limit
- **Base de données** : MySQL (locale via WampServer / phpMyAdmin)
- **Frontend** : HTML, CSS, JavaScript, Bootstrap 5
- **API externe** : TMDB (The Movie Database)

## Fonctionnalités

- Inscription et connexion avec sessions et mots de passe hachés (bcrypt)
- Trois rôles : `user`, `critique`, `admin`
- Catalogue de séries importé depuis l'API TMDB
- Publication, édition et suppression de critiques
- Likes et dislikes sur les critiques et sur les séries
- Catégorisation des critiques (plusieurs genres possibles par critique)
- Page regroupant toutes les critiques avec filtres par catégorie et tri par date ou popularité
- Tableau de bord personnel du critique
- Espace administrateur (gestion des utilisateurs, catégories, épinglage)
- Barre de recherche de séries

## Installation

1. Cloner le dépôt :
   ```bash
   git clone https://github.com/4me89/ProjetWeb.git
   cd ProjetWeb/Jour1/Main/Backend
   ```

2. Installer les dépendances :
   ```bash
   npm install
   ```

3. Créer la base de données MySQL en exécutant le script `../Db/Tables.sql` dans phpMyAdmin (ou avec la commande `mysql`).

4. Créer un fichier `.env` dans le dossier `Backend/` avec le contenu suivant :
   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=votre_mot_de_passe
   DB_NAME=revieweo
   SESSION_SECRET=une_chaine_aleatoire_longue
   TMDB_API_KEY=votre_cle_tmdb
   ```

5. Démarrer le serveur :
   ```bash
   node server.js
   ```

6. Ouvrir le navigateur sur `http://localhost:3000`.

## Structure du projet

```
Jour1/Main/
├── Backend/          # Serveur Express, routes API, auth, classe Critique
│   ├── server.js
│   ├── auth.js
│   ├── db.js
│   ├── Critique.js
│   └── package.json
├── Db/
│   └── Tables.sql    # Schéma SQL (User, Serie, Critique, Categorie, Like, ...)
├── LoginPage/        # Pages de connexion et d'inscription
├── Series/           # Scripts et page de détail d'une série
├── Main.html         # Accueil
├── critiques.html    # Toutes les critiques avec filtres
├── dashboard.html    # Tableau de bord du critique
└── admin.html        # Espace administrateur
```

## Sécurité

- Requêtes SQL paramétrées (protection contre les injections)
- Mots de passe hachés avec bcryptjs avant stockage
- Rate limiting sur les routes de connexion et d'inscription
- En-têtes HTTP de sécurité (`X-Content-Type-Options`, `X-Frame-Options`, `X-Powered-By` désactivé)
- Secrets stockés dans `.env` (ignoré par Git)
- Cookies de session en `sameSite: lax`

## Auteurs

- [4me89](https://github.com/4me89)
- [christellemouawad888-coder](https://github.com/christellemouawad888-coder)
