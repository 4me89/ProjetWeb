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

app.get('/Series/serie.html', (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/');
    }
    next();
});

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
    if (!req.session.user) {
        return res.status(401).send('Non connecte');
    }
    const [critiques] = await db.query(
        `SELECT c.id, c.Title, c.Content, c.Note, u.pseudo,
            (SELECT COUNT(*) FROM \`Like\` WHERE id_critique = c.id AND type = 'like') AS likes,
            (SELECT COUNT(*) FROM \`Like\` WHERE id_critique = c.id AND type = 'dislike') AS dislikes,
            (SELECT type FROM \`Like\` WHERE id_critique = c.id AND id_user = ?) AS monVote
        FROM Critique c JOIN \`User\` u ON u.id = c.id_user
        WHERE c.id_serie = ? ORDER BY c.id DESC`,
        [req.session.user.id, req.params.id]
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

app.post('/api/critiques/:id/vote', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).send('Non connecte');
    }

    const type = req.body.type;
    if (type !== 'like' && type !== 'dislike') {
        return res.status(400).send('Vote invalide');
    }

    const [votes] = await db.query(
        'SELECT type FROM `Like` WHERE id_user = ? AND id_critique = ?',
        [req.session.user.id, req.params.id]
    );

    if (votes.length > 0 && votes[0].type === type) {
        await db.query('DELETE FROM `Like` WHERE id_user = ? AND id_critique = ?', [req.session.user.id, req.params.id]);
    } else {
        await db.query(
            'REPLACE INTO `Like` (id_user, id_critique, type) VALUES (?, ?, ?)',
            [req.session.user.id, req.params.id, type]
        );
    }
    res.send('ok');
});

app.get('/api/series/:id/votes', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).send('Non connecte');
    }
    const [resultat] = await db.query(
        `SELECT
            (SELECT COUNT(*) FROM Like_Serie WHERE id_serie = ? AND type = 'like') AS likes,
            (SELECT COUNT(*) FROM Like_Serie WHERE id_serie = ? AND type = 'dislike') AS dislikes,
            (SELECT type FROM Like_Serie WHERE id_serie = ? AND id_user = ?) AS monVote`,
        [req.params.id, req.params.id, req.params.id, req.session.user.id]
    );
    res.json(resultat[0]);
});

app.post('/api/series/:id/vote', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).send('Non connecte');
    }

    const type = req.body.type;
    if (type !== 'like' && type !== 'dislike') {
        return res.status(400).send('Vote invalide');
    }

    await db.query('INSERT IGNORE INTO Serie (id, titre) VALUES (?, ?)', [req.params.id, req.body.serie]);

    const [votes] = await db.query(
        'SELECT type FROM Like_Serie WHERE id_user = ? AND id_serie = ?',
        [req.session.user.id, req.params.id]
    );

    if (votes.length > 0 && votes[0].type === type) {
        await db.query('DELETE FROM Like_Serie WHERE id_user = ? AND id_serie = ?', [req.session.user.id, req.params.id]);
    } else {
        await db.query(
            'REPLACE INTO Like_Serie (id_user, id_serie, type) VALUES (?, ?, ?)',
            [req.session.user.id, req.params.id, type]
        );
    }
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
    if (!data.overview) {
        const anglais = await tmdb('/tv/' + req.params.id + '?language=en-US');
        data.overview = anglais.overview;
    }
    res.json(data);
});

app.listen(PORT, '127.0.0.1', () => {
    console.log('Serveur lance sur http://localhost:3000');
});
