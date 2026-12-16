require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const auth = require('./auth');
const db = require('./db');
const app = express();
const PORT = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 3600000
    }
}));

app.use('/LoginPage', express.static(path.join(__dirname, '../LoginPage')));
app.use('/Series', express.static(path.join(__dirname, '../Series')));

app.get('/', (req, res) => {
    if (req.session.user) {
        return res.redirect('/Main.html');
    }
    res.redirect('/LoginPage/LoginPage.html');
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '../LoginPage/Inscription.html'));
});

app.post('/register', async (req, res) => {
    const { pseudo, email, password, password2 } = req.body;

    if (!pseudo || !email || !password || password.length < 8) {
        return res.send('Informations invalides. <a href="/register">Retour</a>');
    }
    if (password !== password2) {
        return res.send('Les mots de passe ne sont pas identiques. <a href="/register">Retour</a>');
    }

    try {
        await auth.register(pseudo.trim(), email.trim(), password);
        res.redirect('/');
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.send('Email ou pseudo deja utilise. <a href="/register">Retour</a>');
        }
        res.send('Erreur inscription. <a href="/register">Retour</a>');
    }
});

app.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await auth.login(email, password);
        if (!user) {
            return res.redirect('/LoginPage/ErrorPage.html');
        }
        req.session.regenerate((error) => {
            if (error) {
                return res.send('Erreur session');
            }
            req.session.user = user;
            res.redirect('/Main.html');
        });
    } catch (error) {
        res.send('Erreur connexion');
    }
});

app.get('/Main.html', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }
    res.sendFile(path.join(__dirname, '../Main.html'));
});

app.get('/me', (req, res) => {
    if (!req.session.user) {
        return res.status(401).send('Non connecte');
    }
    res.json(req.session.user);
});

app.post('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/');
    });
});

app.get('/api/series/:id/critiques', async (req, res) => {
    const [critiques] = await db.query(
        'SELECT c.Title, c.Content, c.Note, u.pseudo FROM Critique c JOIN `User` u ON u.id = c.id_user WHERE c.id_serie = ? ORDER BY c.id DESC',
        [req.params.id]
    );
    res.json(critiques);
});

app.post('/api/series/:id/critiques', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).send('Non connecte');
    }

    const { serie, titre, note, contenu } = req.body;

    await db.query('INSERT IGNORE INTO Serie (id, titre) VALUES (?, ?)', [req.params.id, serie]);
    await db.query(
        'INSERT INTO Critique (Title, Content, Note, Date_Creation, id_user, id_serie) VALUES (?, ?, ?, CURDATE(), ?, ?)',
        [titre, contenu, note, req.session.user.id, req.params.id]
    );
    res.send('ok');
});

async function tmdb(url) {
    const reponse = await fetch('https://api.themoviedb.org/3' + url, {
        headers: { Authorization: 'Bearer ' + process.env.TMDB_TOKEN }
    });
    return reponse.json();
}

app.get('/api/tmdb/populaires', async (req, res) => {
    const data = await tmdb('/tv/popular?language=fr-FR');
    res.json(data.results);
});

app.get('/api/tmdb/series/:id', async (req, res) => {
    const data = await tmdb('/tv/' + req.params.id + '?language=fr-FR');
    res.json(data);
});

app.listen(PORT, '127.0.0.1', () => {
    console.log('Serveur lance sur http://localhost:3000');
});
