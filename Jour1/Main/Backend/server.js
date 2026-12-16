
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
app.use('/LoginPage', express.static(
    path.join(__dirname, '../LoginPage')
));
app.use('/Series', express.static(
    path.join(__dirname, '../Series')
));
app.get('/', (req, res) => {
    if (req.session.user) {
        return res.redirect('/Main.html');
    }
    res.redirect('/LoginPage/LoginPage.html');
});
// Inscription
app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '../LoginPage/Inscription.html'));
});
app.post('/register', async (req, res) => {
    const { pseudo, email, password } = req.body;
    if (typeof pseudo !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string') {
        return res.status(400).send('Champs invalides');
    }
    if (!pseudo.trim() || pseudo.length > 12 ||
        !email.includes('@') || email.length > 255 ||
        password.length < 8 ||
        Buffer.byteLength(password, 'utf8') > 72) {
        return res.status(400).send('Informations invalides');
    }
    try {
        await auth.register(pseudo.trim(), email.trim(), password);
        res.redirect('/');
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).send('Email ou pseudo deja utilise');
        }
        res.status(500).send('Erreur inscription');
    }
});
// Connexion
app.post('/login', async (req, res) => {
    const { email, password } = req.body;
    if (typeof email !== 'string' ||
        typeof password !== 'string') {
        return res.redirect('/LoginPage/LoginPage.html?erreur=connexion');
    }
    try {
        const user = await auth.login(email, password);
        if (!user) {
            return res.redirect('/LoginPage/LoginPage.html?erreur=connexion');
        }
        req.session.regenerate((error) => {
            if (error) {
                return res.status(500).send('Erreur session');
            }
            req.session.user = user;
            req.session.save((error) => {
                if (error) {
                    return res.status(500).send('Erreur session');
                }
                res.redirect('/Main.html');
            });
        });
    } catch (error) {
        res.redirect('/LoginPage/LoginPage.html?erreur=serveur');
    }
});
// Page principale
app.get('/Main.html', (req, res) => {
    if (!req.session.user) {
        return res.redirect('/');
    }
    res.sendFile(path.join(__dirname, '../Main.html'));
});
// Informations utilisateur
app.get('/me', (req, res) => {
    if (!req.session.user) {
        return res.status(401).send('Non connecte');
    }
    res.json(req.session.user);
});
// Deconnexion
app.post('/logout', (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).send('Erreur deconnexion');
        }
        res.clearCookie('connect.sid');
        res.redirect('/');
    });
});
app.get('/test-logout', (req, res) => {
    res.send(`
        <form action="/logout" method="post">
            <button type="submit">Se deconnecter</button>
        </form>
    `);
});
app.get('/deconnexion', (req, res) => {
    res.send(`
        <form action="/logout" method="post">
            <button type="submit">Se deconnecter</button>
        </form>
    `);
});
// Afficher les critiques
app.get('/api/series/:id/critiques', async (req, res) => {
    try {
        const [critiques] = await db.query(
            'SELECT c.id, c.id_user, c.Title, c.Content, c.Note, c.Date_Creation, u.pseudo FROM Critique c JOIN `User` u ON u.id = c.id_user WHERE c.id_serie = ? ORDER BY c.id DESC',
            [req.params.id]
        );
        res.json(critiques);
    } catch (error) {
        res.status(500).json({ erreur: 'Erreur serveur' });
    }
});
// Publier une critique
app.post('/api/series/:id/critiques', async (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            erreur: 'Connecte-toi pour publier une critique.'
        });
    }
    const { titre, contenu, note } = req.body;
    const noteNum = Number(note);
    if (!titre || !contenu || !Number.isInteger(noteNum) ||
        noteNum < 0 || noteNum > 5) {
        return res.status(400).json({
            erreur: 'Titre, critique et note obligatoires.'
        });
    }
    try {
        await db.query(
            'INSERT INTO Critique (Title, Content, Note, Date_Creation, id_user, id_serie) VALUES (?, ?, ?, CURDATE(), ?, ?)',
            [titre, contenu, noteNum, req.session.user.id, req.params.id]
        );
        res.status(201).json({ ok: true });
    } catch (error) {
        res.status(500).json({ erreur: 'Erreur serveur' });
    }
});
// Modifier une critique
app.put('/api/critiques/:id', async (req, res) => {
    const user = req.session.user;
    if (!user) {
        return res.status(401).json({
            erreur: 'Non connecte'
        });
    }
    const { titre, contenu, note } = req.body;
    const noteNum = Number(note);
    if (typeof titre !== 'string' ||
        typeof contenu !== 'string' ||
        !titre.trim() || titre.length > 50 ||
        !contenu.trim() ||
        note === '' || note === null ||
        !Number.isInteger(noteNum) ||
        noteNum < 0 || noteNum > 5) {
        return res.status(400).json({
            erreur: 'Informations invalides'
        });
    }
    try {
        const [critiques] = await db.query(
            'SELECT id_user FROM Critique WHERE id = ?',
            [req.params.id]
        );
        if (critiques.length === 0) {
            return res.status(404).json({
                erreur: 'Critique introuvable'
            });
        }
        if (critiques[0].id_user !== user.id &&
            user.role !== 'admin') {
            return res.status(403).json({
                erreur: 'Tu ne peux pas modifier cette critique'
            });
        }
        await db.query(
            'UPDATE Critique SET Title = ?, Content = ?, Note = ? WHERE id = ? AND (id_user = ? OR ? = \'admin\')',
            [titre, contenu, noteNum, req.params.id, user.id, user.role]
        );
        res.json({ ok: true });
    } catch (error) {
        res.status(500).json({ erreur: 'Erreur serveur' });
    }
});
// Supprimer une critique
app.delete('/api/critiques/:id', async (req, res) => {
    const user = req.session.user;
    if (!user) {
        return res.status(401).json({
            erreur: 'Non connecte'
        });
    }
    try {
        const [critiques] = await db.query(
            'SELECT id_user FROM Critique WHERE id = ?',
            [req.params.id]
        );
        if (critiques.length === 0) {
            return res.status(404).json({
                erreur: 'Critique introuvable'
            });
        }
        if (critiques[0].id_user !== user.id &&
            user.role !== 'admin') {
            return res.status(403).json({
                erreur: 'Tu ne peux pas supprimer cette critique'
            });
        }
        const [resultat] = await db.query(
            'DELETE FROM Critique WHERE id = ? AND (id_user = ? OR ? = \'admin\')',
            [req.params.id, user.id, user.role]
        );
        if (resultat.affectedRows === 0) {
            return res.status(404).json({
                erreur: 'Critique introuvable'
            });
        }
        res.json({ ok: true });
    } catch (error) {
        res.status(500).json({ erreur: 'Erreur serveur' });
    }
});
app.listen(PORT, '127.0.0.1', () => {
    console.log('Serveur lance sur http://localhost:3000');
});
