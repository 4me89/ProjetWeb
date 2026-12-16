const params = new URLSearchParams(window.location.search);
const id = params.get('id');

let nom = '';

async function afficherSerie() {
    const reponse = await fetch('/api/tmdb/series/' + id);
    const serie = await reponse.json();

    nom = serie.name;
    document.getElementById('titre').textContent = serie.name;
    document.getElementById('annee').textContent = serie.first_air_date;
    document.getElementById('resume').textContent = serie.overview || 'Pas de description.';
    document.getElementById('affiche').src = 'https://image.tmdb.org/t/p/w500' + serie.poster_path;
}

async function afficherVotesSerie() {
    const reponse = await fetch('/api/series/' + id + '/votes');
    const votes = await reponse.json();

    const zone = document.getElementById('votes-serie');
    zone.innerHTML = '';

    const url = '/api/series/' + id + '/vote';
    zone.append(boutonVote(url, 'like', '👍 ' + votes.likes, afficherVotesSerie, votes.monVote));
    zone.append(boutonVote(url, 'dislike', '👎 ' + votes.dislikes, afficherVotesSerie, votes.monVote));
}

async function afficherCritiques() {
    const reponse = await fetch('/api/series/' + id + '/critiques');
    const critiques = await reponse.json();

    const liste = document.getElementById('liste');
    liste.innerHTML = '';

    for (const critique of critiques) {
        const li = document.createElement('li');
        li.className = 'list-group-item';
        li.textContent = critique.pseudo + ' : ' + critique.Note + '/5 - ' + critique.Title + ' - ' + critique.Content;

        const boutons = document.createElement('div');
        boutons.className = 'mt-2';
        const url = '/api/critiques/' + critique.id + '/vote';
        boutons.append(boutonVote(url, 'like', '👍 ' + critique.likes, afficherCritiques, critique.monVote));
        boutons.append(boutonVote(url, 'dislike', '👎 ' + critique.dislikes, afficherCritiques, critique.monVote));

        li.append(boutons);
        liste.append(li);
    }
}

function boutonVote(url, type, texte, rafraichir, monVote) {
    const bouton = document.createElement('button');
    if (monVote === type) {
        bouton.className = 'btn btn-light btn-sm me-2';
    } else {
        bouton.className = 'btn btn-outline-light btn-sm me-2';
    }
    bouton.textContent = texte;

    bouton.addEventListener('click', async () => {
        const reponse = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: type, serie: nom })
        });

        if (reponse.ok) {
            rafraichir();
        } else {
            window.location = '/';
        }
    });

    return bouton;
}

const form = document.getElementById('form-critique');

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const reponse = await fetch('/api/series/' + id + '/critiques', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            serie: nom,
            titre: form.titre.value,
            note: form.note.value,
            contenu: form.contenu.value
        })
    });

    if (reponse.ok) {
        form.reset();
        afficherCritiques();
    } else {
        window.location = '/';
    }
});

afficherSerie();
afficherVotesSerie();
afficherCritiques();
