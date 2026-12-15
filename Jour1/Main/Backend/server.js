const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use('/LoginPage', express.static(
    path.join(__dirname, '../LoginPage')
));
app.get('/', (req, res) => {
    res.redirect('/LoginPage/LoginPage.html');
});
app.post('/login', (req, res) => {
    const email = req.body.email;
    const password = req.body.password;
    if (!email || !password) {
        return res.send('Veuillez remplir les champs.');
    }
    res.send('Formulaire bien recu !');
});
app.listen(PORT, () => {
    console.log('Serveur lance sur http://localhost:3000');
});