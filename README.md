# Revieweo

Site web de critiques de séries TV, réalisé en binôme dans le cadre d'un projet web scolaire.

Les utilisateurs peuvent consulter un catalogue de séries alimenté par l'API TMDB, publier des critiques avec une note et un ou plusieurs genres, aimer ou disliker des critiques et des séries, et retrouver leurs publications dans un tableau de bord personnel. Un espace administrateur permet de gérer les utilisateurs, les catégories et d'épingler les meilleures critiques.

## Technologies

Le backend est écrit en Node.js avec Express 5 et mysql2, les sessions sont gérées par express-session, les mots de passe hachés avec bcryptjs, et les variables sensibles chargées via dotenv. Le frontend est en HTML, CSS et JavaScript, stylé avec Bootstrap 5. La base de données MySQL tourne en local via WampServer et phpMyAdmin. Les séries sont importées depuis l'API publique TMDB.

## Installation

Cloner le dépôt, puis dans `Jour1/Main/Backend/` installer les dépendances avec `npm install`. Créer la base de données en exécutant le script `Jour1/Main/Db/Tables.sql` dans phpMyAdmin. Créer ensuite un fichier `.env` dans le dossier `Backend/` contenant les variables `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `SESSION_SECRET` et `TMDB_API_KEY`. Démarrer le serveur avec `node server.js` et ouvrir le navigateur sur `http://localhost:3000`.

## Structure

Le code se trouve sous `Jour1/Main/`. Le dossier `Backend/` contient le serveur Express, les routes API, le fichier d'authentification et la classe `Critique`. Le dossier `Db/` contient le schéma SQL. Les pages HTML principales sont à la racine (`Main.html` pour l'accueil, `critiques.html` pour la liste de toutes les critiques, `dashboard.html` pour l'espace critique, `admin.html` pour l'espace administrateur), avec les formulaires de connexion dans `LoginPage/` et les scripts des pages séries dans `Series/`.

## Auteurs

- [4me89](https://github.com/4me89)
- [christellemouawad888-coder](https://github.com/christellemouawad888-coder)
