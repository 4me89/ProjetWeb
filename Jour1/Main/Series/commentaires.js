const zone = document.querySelector('[data-serie-id]');
const serieId = zone.dataset.serieId;
const liste = document.getElementById('liste-critiques');
const form = document.getElementById('form-critique');
const message = document.getElementById('message-critique');
const nbCritiques = document.getElementById('nb-critiques');
const noteMoyenne = document.getElementById('note-moyenne');

function etoiles(note) {
    return '★'.repeat(note) + '☆'.repeat(5 - note);
}

function creerCritique(c) {
    const bloc = document.createElement('article');
    bloc.className = 'critique';

    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.textContent = c.pseudo.charAt(0).toUpperCase();

    const corps = document.createElement('div');

    const entete = document.createElement('div');
    entete.className = 'critique-entete';
    const pseudo = document.createElement('strong');
    pseudo.textContent = c.pseudo;
    const note = document.createElement('span');
    note.className = 'critique-note';
    note.textContent = etoiles(c.Note);
    const date = document.createElement('small');
    date.textContent = new Date(c.Date_Creation).toLocaleDateString('fr-FR');
    entete.append(pseudo, note, date);

    const titre = document.createElement('h4');
    titre.textContent = c.Title;

    const texte = document.createElement('p');
    texte.textContent = c.Content;

    corps.append(entete, titre, texte);
    bloc.append(avatar, corps);
    return bloc;
}

async function chargerCritiques() {
    const res = await fetch('/api/series/' + serieId + '/critiques');
    const critiques = await res.json();

    liste.innerHTML = '';
    if (!res.ok) {
        liste.textContent = 'Impossible de charger les critiques.';
        return;
    }

    nbCritiques.textContent = '(' + critiques.length + ')';

    if (critiques.length === 0) {
        liste.textContent = 'Aucune critique pour le moment. Sois le premier !';
        return;
    }

    const moyenne = critiques.reduce((total, c) => total + c.Note, 0) / critiques.length;
    noteMoyenne.textContent = '★ ' + moyenne.toFixed(1) + '/5';

    for (const c of critiques) {
        liste.append(creerCritique(c));
    }
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const res = await fetch('/api/series/' + serieId + '/critiques', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            titre: form.titre.value,
            contenu: form.contenu.value,
            note: form.note.value
        })
    });
    const data = await res.json();

    if (!res.ok) {
        message.textContent = data.erreur;
        return;
    }

    message.textContent = 'Critique publiée !';
    form.reset();
    chargerCritiques();
});

chargerCritiques();
