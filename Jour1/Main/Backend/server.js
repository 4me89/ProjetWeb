const express = require('express');
const session = require('express-session');
const path = require('path');
const db = require('./db');
const app = express();
const PORT = 3000;
const FRONT = path.join(__dirname, '..');

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET || 'change-moi',
    resave: false,
    saveUninitialized: false
}));

// Pages du site (on ne sert que ces dossiers, pas Backend/ ni Db/)
app.use('/LoginPage', express.static(path.join(FRONT, 'LoginPage')));
app.use('/Series', express.static(path.join(FRONT, 'Series')));
app.get(['/', '/Main.html'], (req, res) => {
    res.sendFile(path.join(FRONT, 'Main.html'));
});
app.get('/Main.css', (req, res) => {
    res.sendFile(path.join(FRONT, 'Main.css'));
});

app.post('/login', (req, res) => {
    const email = req.body.email;
    const password = req.body.password;
    if (!email || !password) {
        return res.send('Veuillez remplir les champs.');
    }
    res.send('Formulaire bien recu !');
});

// Liste des critiques d'une serie
app.get('/api/series/:id/critiques', async (req, res) => {
    try {
        const [critiques] = await db.query(
            `SELECT c.id, c.Title, c.Content, c.Note, c.Date_Creation, u.pseudo
             FROM Critique c
             JOIN \`User\` u ON u.id = c.id_user
             WHERE c.id_serie = ?
             ORDER BY c.id DESC`,
            [req.params.id]
        );
        res.json(critiques);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur serveur' });
    }
});

// Ajouter une critique (il faut etre connecte)
app.post('/api/series/:id/critiques', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ erreur: 'Connecte-toi pour publier une critique.' });
    }

    const { titre, contenu, note } = req.body;
    const noteNum = Number(note);
    if (!titre || !contenu || !Number.isInteger(noteNum) || noteNum < 0 || noteNum > 5) {
        return res.status(400).json({ erreur: 'Titre, critique et note (0 a 5) obligatoires.' });
    }

    try {
        await db.query(
            `INSERT INTO Critique (Title, Content, Note, Date_Creation, id_user, id_serie)
             VALUES (?, ?, ?, CURDATE(), ?, ?)`,
            [titre, contenu, noteNum, req.session.userId, req.params.id]
        );
        res.status(201).json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur serveur' });
    }
});

app.listen(PORT, () => {
    console.log('Serveur lance sur http://localhost:3000');
});
