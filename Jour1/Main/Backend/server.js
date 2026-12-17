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
        await auth.register(pseudo.trim(), email.trim(), password);
        res.redirect('/');
    } catch (error) {
        if (error.code == 'ER_DUP_ENTRY') {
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
            return res.redirect('/LoginPage/LoginPage.html?erreur');
        }
        req.session.regenerate((error) => {
            if (error) {
                return res.send('Erreur session');
            }
            req.session.user = user;
            res.redirect('/Main.html?bienvenue');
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

app.use('/api', connecte);
app.use('/api/admin', admin);

app.get('/api/series/:id/critiques', async (req, res) => {
    const sql = "SELECT c.id, c.id_user, c.Title, c.Content, c.Note, c.epingle, u.pseudo, cat.name AS categorie, "
        + "(SELECT COUNT(*) FROM `Like` WHERE id_critique = c.id AND type = 'like') AS likes, "
        + "(SELECT COUNT(*) FROM `Like` WHERE id_critique = c.id AND type = 'dislike') AS dislikes, "
        + "(SELECT type FROM `Like` WHERE id_critique = c.id AND id_user = ?) AS monVote "
        + "FROM Critique c "
        + "JOIN `User` u ON u.id = c.id_user "
        + "LEFT JOIN Critique_Categorie cc ON cc.id_critique = c.id "
        + "LEFT JOIN Categorie cat ON cat.id = cc.id_categorie "
        + "WHERE c.id_serie = ? ORDER BY c.epingle DESC, c.id DESC";

    const [critiques] = await db.query(sql, [req.session.user.id, req.params.id]);
    res.json(critiques);
});

app.post('/api/series/:id/critiques', async (req, res) => {
    if (req.session.user.role == 'user') {
        return res.status(403).send('Seuls les critiques peuvent publier');
    }

    const { serie, titre, note, contenu, categorie } = req.body;

    if (!titre || !contenu || note < 1 || note > 5) {
        return res.status(400).send('Titre, critique et note obligatoires');
    }

    await db.query('INSERT IGNORE INTO Serie (id, titre) VALUES (?, ?)', [req.params.id, serie]);
    const [resultat] = await db.query(
        'INSERT INTO Critique (Title, Content, Note, Date_Creation, id_user, id_serie) VALUES (?, ?, ?, CURDATE(), ?, ?)',
        [titre, contenu, note, req.session.user.id, req.params.id]
    );
    await db.query(
        'INSERT INTO Critique_Categorie (id_critique, id_categorie) VALUES (?, ?)',
        [resultat.insertId, categorie]
    );
    res.send('ok');
});

async function peutModifier(req) {
    const [critiques] = await db.query('SELECT id_user FROM Critique WHERE id = ?', [req.params.id]);
    if (critiques.length == 0) {
        return false;
    }
    return critiques[0].id_user == req.session.user.id || req.session.user.role == 'admin';
}

app.put('/api/critiques/:id', async (req, res) => {
    const { titre, contenu, note } = req.body;

    if (!titre || !contenu || note < 1 || note > 5) {
        return res.status(400).send('Informations invalides');
    }
    if (!(await peutModifier(req))) {
        return res.status(403).send('Tu ne peux pas modifier cette critique');
    }

    await db.query('UPDATE Critique SET Title = ?, Content = ?, Note = ? WHERE id = ?', [titre, contenu, note, req.params.id]);
    res.send('ok');
});

app.delete('/api/critiques/:id', async (req, res) => {
    if (!(await peutModifier(req))) {
        return res.status(403).send('Tu ne peux pas supprimer cette critique');
    }

    await db.query('DELETE FROM Critique WHERE id = ?', [req.params.id]);
    res.send('ok');
});

app.post('/api/critiques/:id/vote', async (req, res) => {
    const type = req.body.type;
    if (type != 'like' && type != 'dislike') {
        return res.status(400).send('Vote invalide');
    }

    const idUser = req.session.user.id;
    const idCritique = req.params.id;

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
    if (type != 'like' && type != 'dislike') {
        return res.status(400).send('Vote invalide');
    }

    await db.query('INSERT IGNORE INTO Serie (id, titre) VALUES (?, ?)', [req.params.id, req.body.serie]);

    const idUser = req.session.user.id;
    const idSerie = req.params.id;

    const [votes] = await db.query('SELECT type FROM Like_Serie WHERE id_user = ? AND id_serie = ?', [idUser, idSerie]);
    await db.query('DELETE FROM Like_Serie WHERE id_user = ? AND id_serie = ?', [idUser, idSerie]);

    if (votes.length == 0 || votes[0].type != type) {
        await db.query('INSERT INTO Like_Serie (id_user, id_serie, type) VALUES (?, ?, ?)', [idUser, idSerie, type]);
    }
    res.send('ok');
});

app.get('/critiques.html', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }
    res.sendFile(path.join(__dirname, '../critiques.html'));
});

app.get('/api/critiques', async (req, res) => {
    const sql = "SELECT c.id, c.Title, c.Content, c.Note, c.Date_Creation, c.epingle, c.id_serie, "
        + "s.titre AS serie, u.pseudo, cat.name AS categorie, "
        + "(SELECT COUNT(*) FROM `Like` WHERE id_critique = c.id AND type = 'like') AS likes, "
        + "(SELECT COUNT(*) FROM `Like` WHERE id_critique = c.id AND type = 'dislike') AS dislikes "
        + "FROM Critique c "
        + "JOIN `User` u ON u.id = c.id_user "
        + "JOIN Serie s ON s.id = c.id_serie "
        + "LEFT JOIN Critique_Categorie cc ON cc.id_critique = c.id "
        + "LEFT JOIN Categorie cat ON cat.id = cc.id_categorie "
        + "ORDER BY c.epingle DESC, c.id DESC";

    const [critiques] = await db.query(sql);
    res.json(critiques);
});

app.get('/dashboard.html', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }
    res.sendFile(path.join(__dirname, '../dashboard.html'));
});

app.get('/api/mes-critiques', async (req, res) => {
    const sql = "SELECT c.id, c.Title, c.Note, c.Date_Creation, c.id_serie, s.titre AS serie, "
        + "(SELECT COUNT(*) FROM `Like` WHERE id_critique = c.id AND type = 'like') AS likes, "
        + "(SELECT COUNT(*) FROM `Like` WHERE id_critique = c.id AND type = 'dislike') AS dislikes "
        + "FROM Critique c "
        + "JOIN Serie s ON s.id = c.id_serie "
        + "WHERE c.id_user = ? ORDER BY c.id DESC";

    const [critiques] = await db.query(sql, [req.session.user.id]);
    res.json(critiques);
});

app.get('/api/categories', async (req, res) => {
    const [categories] = await db.query('SELECT id, name FROM Categorie ORDER BY name');
    res.json(categories);
});

app.get('/admin.html', (req, res) => {
    if (!req.session.user || req.session.user.role != 'admin') {
        return res.redirect('/');
    }
    res.sendFile(path.join(__dirname, '../admin.html'));
});

app.get('/api/admin/users', async (req, res) => {
    const [users] = await db.query('SELECT id, pseudo, email, role FROM `User` ORDER BY id');
    res.json(users);
});

app.post('/api/admin/users/:id/role', async (req, res) => {
    const role = req.body.role;
    if (role != 'user' && role != 'critique' && role != 'admin') {
        return res.status(400).send('Role invalide');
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

app.get('/api/admin/critiques', async (req, res) => {
    const sql = "SELECT c.id, c.Title, c.epingle, s.titre AS serie, u.pseudo "
        + "FROM Critique c "
        + "JOIN `User` u ON u.id = c.id_user "
        + "JOIN Serie s ON s.id = c.id_serie "
        + "ORDER BY c.id DESC";

    const [critiques] = await db.query(sql);
    res.json(critiques);
});

app.delete('/api/admin/critiques/:id', async (req, res) => {
    await db.query('DELETE FROM Critique WHERE id = ?', [req.params.id]);
    res.send('ok');
});

app.post('/api/admin/critiques/:id/epingle', async (req, res) => {
    await db.query('UPDATE Critique SET epingle = NOT epingle WHERE id = ?', [req.params.id]);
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
