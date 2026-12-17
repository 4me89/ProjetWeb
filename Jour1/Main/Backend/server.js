require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const { rateLimit } = require('express-rate-limit');
const auth = require('./auth');
const db = require('./db');
const Critique = require('./Critique');
const app = express();
const PORT = 3000;

app.disable('x-powered-by');

app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
});

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: { maxAge: 3600000, sameSite: 'lax' }
}));

function connecte(req, res, next) {
    if (req.session.user) {
        next();
    } else {
        res.status(401).send('Non connecte');
    }
}

function admin(req, res, next) {
    if (req.session.user.role == 'admin') {
        next();
    } else {
        res.status(403).send('Interdit');
    }
}

// Pages

app.get('/', (req, res) => {
    if (req.session.user) {
        return res.redirect('/Main.html');
    }
    res.redirect('/LoginPage/LoginPage.html');
});

function pageConnecte(req, res, next) {
    if (req.session.user) {
        next();
    } else {
        res.redirect('/');
    }
}

app.get('/Series/serie.html', pageConnecte);

app.get('/dashboard.html', pageConnecte, (req, res) => {
    if (req.session.user.role == 'user') {
        return res.redirect('/Main.html');
    }
    res.sendFile(path.join(__dirname, '../dashboard.html'));
});

app.get(['/Main.html', '/critiques.html'], pageConnecte, (req, res) => {
    res.sendFile(path.join(__dirname, '..', req.path));
});

app.get('/admin.html', (req, res) => {
    if (!req.session.user || req.session.user.role != 'admin') {
        return res.redirect('/');
    }
    res.sendFile(path.join(__dirname, '../admin.html'));
});

app.use('/LoginPage', express.static(path.join(__dirname, '../LoginPage')));
app.use('/Series', express.static(path.join(__dirname, '../Series')));

// Inscription et connexion

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '../LoginPage/Inscription.html'));
});

app.post('/register', async (req, res) => {
    const { password, password2 } = req.body;
    const pseudo = (req.body.pseudo || '').trim();
    const email = (req.body.email || '').trim();

    if (!pseudo || !email || !email.includes('@') || !password || password.length < 8) {
        return res.send('Informations invalides. <a href="/register">Retour</a>');
    }
    if (pseudo.length > 12) {
        return res.send('Le pseudo doit faire 12 caracteres maximum. <a href="/register">Retour</a>');
    }
    if (password != password2) {
        return res.send('Les mots de passe ne sont pas identiques. <a href="/register">Retour</a>');
    }

    try {
        await auth.register(pseudo, email, password);
        res.redirect('/');
    } catch (error) {
        if (error.code == 'ER_DUP_ENTRY') {
            return res.send('Email ou pseudo deja utilise. <a href="/register">Retour</a>');
        }
        res.send('Erreur inscription. <a href="/register">Retour</a>');
    }
});

const limiteLogin = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: 'Trop de tentatives, reessaie dans 15 minutes.'
});

app.post('/login', limiteLogin, async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.redirect('/LoginPage/LoginPage.html?erreur');
    }

    const user = await auth.login(email.trim(), password);
    if (!user) {
        return res.redirect('/LoginPage/LoginPage.html?erreur');
    }

    req.session.regenerate(() => {
        req.session.user = user;
        res.redirect('/Main.html?bienvenue');
    });
});

app.get('/me', connecte, (req, res) => {
    res.json(req.session.user);
});

app.post('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/');
    });
});

app.use('/api', connecte);
app.use('/api/admin', admin);

// Critiques

app.get('/api/critiques', async (req, res) => {
    res.json(await Critique.lister());
});

app.get('/api/series/:id/critiques', async (req, res) => {
    res.json(await Critique.listerParSerie(req.params.id, req.session.user.id));
});

app.get('/api/mes-critiques', async (req, res) => {
    res.json(await Critique.listerParUser(req.session.user.id));
});

app.post('/api/series/:id/critiques', async (req, res) => {
    const { serie, titre, note, contenu, categorie } = req.body;

    if (req.session.user.role == 'user') {
        return res.status(403).send('Seuls les critiques peuvent publier');
    }
    if (!titre || !contenu || !(note >= 1 && note <= 5)) {
        return res.status(400).send('Titre, critique et note obligatoires');
    }
    if (titre.length > 50) {
        return res.status(400).send('Le titre doit faire 50 caracteres maximum');
    }

    await Critique.creer(titre, contenu, note, req.session.user.id, req.params.id, serie, categorie);
    res.send('ok');
});

async function peutModifier(req) {
    const auteur = await Critique.auteur(req.params.id);
    return auteur != null && (auteur == req.session.user.id || req.session.user.role == 'admin');
}

app.put('/api/critiques/:id', async (req, res) => {
    const { titre, contenu, note } = req.body;

    if (!titre || !contenu || !(note >= 1 && note <= 5) || titre.length > 50) {
        return res.status(400).send('Informations invalides');
    }
    if (!(await peutModifier(req))) {
        return res.status(403).send('Tu ne peux pas modifier cette critique');
    }

    await Critique.modifier(req.params.id, titre, contenu, note);
    res.send('ok');
});

app.delete('/api/critiques/:id', async (req, res) => {
    if (!(await peutModifier(req))) {
        return res.status(403).send('Tu ne peux pas supprimer cette critique');
    }

    await Critique.supprimer(req.params.id);
    res.send('ok');
});

app.get('/api/categories', async (req, res) => {
    const [categories] = await db.query('SELECT id, name FROM Categorie ORDER BY name');
    res.json(categories);
});

// Likes

app.post('/api/critiques/:id/vote', async (req, res) => {
    const type = req.body.type;
    const idUser = req.session.user.id;
    const idCritique = req.params.id;

    if (type != 'like' && type != 'dislike') {
        return res.status(400).send('Vote invalide');
    }

    const [votes] = await db.query('SELECT type FROM `Like` WHERE id_user = ? AND id_critique = ?', [idUser, idCritique]);
    await db.query('DELETE FROM `Like` WHERE id_user = ? AND id_critique = ?', [idUser, idCritique]);

    if (votes.length == 0 || votes[0].type != type) {
        await db.query('INSERT INTO `Like` (id_user, id_critique, type) VALUES (?, ?, ?)', [idUser, idCritique, type]);
    }
    res.send('ok');
});

app.get('/api/series/:id/votes', async (req, res) => {
    const idSerie = req.params.id;

    const [likes] = await db.query("SELECT COUNT(*) AS total FROM Like_Serie WHERE id_serie = ? AND type = 'like'", [idSerie]);
    const [dislikes] = await db.query("SELECT COUNT(*) AS total FROM Like_Serie WHERE id_serie = ? AND type = 'dislike'", [idSerie]);
    const [monVote] = await db.query('SELECT type FROM Like_Serie WHERE id_serie = ? AND id_user = ?', [idSerie, req.session.user.id]);

    let vote = null;
    if (monVote.length > 0) {
        vote = monVote[0].type;
    }

    res.json({ likes: likes[0].total, dislikes: dislikes[0].total, monVote: vote });
});

app.post('/api/series/:id/vote', async (req, res) => {
    const type = req.body.type;
    const idUser = req.session.user.id;
    const idSerie = req.params.id;

    if (type != 'like' && type != 'dislike') {
        return res.status(400).send('Vote invalide');
    }

    await db.query('INSERT IGNORE INTO Serie (id, titre) VALUES (?, ?)', [idSerie, req.body.serie]);

    const [votes] = await db.query('SELECT type FROM Like_Serie WHERE id_user = ? AND id_serie = ?', [idUser, idSerie]);
    await db.query('DELETE FROM Like_Serie WHERE id_user = ? AND id_serie = ?', [idUser, idSerie]);

    if (votes.length == 0 || votes[0].type != type) {
        await db.query('INSERT INTO Like_Serie (id_user, id_serie, type) VALUES (?, ?, ?)', [idUser, idSerie, type]);
    }
    res.send('ok');
});

// Admin

app.get('/api/admin/users', async (req, res) => {
    const [users] = await db.query('SELECT id, pseudo, email, role FROM `User` ORDER BY id');
    res.json(users);
});

app.post('/api/admin/users/:id/role', async (req, res) => {
    const role = req.body.role;
    if (role != 'user' && role != 'critique' && role != 'admin') {
        return res.status(400).send('Role invalide');
    }
    if (req.params.id == req.session.user.id) {
        return res.status(400).send('Tu ne peux pas changer ton propre role');
    }

    await db.query('UPDATE `User` SET role = ? WHERE id = ?', [role, req.params.id]);
    res.send('ok');
});

app.delete('/api/admin/users/:id', async (req, res) => {
    if (req.params.id == req.session.user.id) {
        return res.status(400).send('Tu ne peux pas te supprimer');
    }

    await db.query('DELETE FROM `User` WHERE id = ?', [req.params.id]);
    res.send('ok');
});

app.post('/api/admin/critiques/:id/epingle', async (req, res) => {
    await Critique.epingler(req.params.id);
    res.send('ok');
});

// Series (API TMDB)

async function tmdb(url) {
    const reponse = await fetch('https://api.themoviedb.org/3' + url, {
        headers: { Authorization: 'Bearer ' + process.env.TMDB_TOKEN }
    });
    return reponse.json();
}

app.get('/api/tmdb/populaires', async (req, res) => {
    const data = await tmdb('/tv/popular?language=fr-FR');
    res.json(data.results || []);
});

app.get('/api/tmdb/recherche', async (req, res) => {
    const data = await tmdb('/search/tv?language=fr-FR&query=' + encodeURIComponent(req.query.q));
    res.json(data.results || []);
});

app.get('/api/tmdb/series/:id', async (req, res) => {
    if (!/^[0-9]+$/.test(req.params.id)) {
        return res.json({});
    }
    const data = await tmdb('/tv/' + req.params.id + '?language=fr-FR');
    if (!data.overview) {
        const anglais = await tmdb('/tv/' + req.params.id + '?language=en-US');
        data.overview = anglais.overview;
    }
    res.json(data);
});

app.use((req, res) => {
    res.status(404).send('Page introuvable. <a href="/">Retour</a>');
});

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).send('Erreur serveur. <a href="/">Retour</a>');
});

app.listen(PORT, '127.0.0.1', () => {
    console.log('Serveur lance sur http://localhost:3000');
});
