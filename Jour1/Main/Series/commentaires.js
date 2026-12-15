// Affiche les critiques d'une serie et envoie les nouvelles (AJAX, sans recharger la page)
const zone = document.querySelector('[data-serie-id]');
const serieId = zone.dataset.serieId;
const liste = document.getElementById('liste-critiques');
const form = document.getElementById('form-critique');
const message = document.getElementById('message-critique');

async function chargerCritiques() {
    const res = await fetch('/api/series/' + serieId + '/critiques');
    const critiques = await res.json();

    liste.innerHTML = '';
    if (!res.ok) {
        liste.textContent = 'Impossible de charger les critiques.';
        return;
    }
    if (critiques.length === 0) {
        liste.textContent = 'Aucune critique pour le moment.';
        return;
    }

    for (const c of critiques) {
        const bloc = document.createElement('article');
        bloc.className = 'critique';

        const titre = document.createElement('h4');
        titre.textContent = c.Title + ' (' + c.Note + '/5)';

        const auteur = document.createElement('small');
        auteur.textContent = 'par ' + c.pseudo + ' le ' + new Date(c.Date_Creation).toLocaleDateString('fr-FR');

        const texte = document.createElement('p');
        texte.textContent = c.Content;

        bloc.append(titre, auteur, texte);
        liste.append(bloc);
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

    message.textContent = 'Critique publiee !';
    form.reset();
    chargerCritiques();
});

chargerCritiques();
