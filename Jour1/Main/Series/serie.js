const params = new URLSearchParams(window.location.search);
const id = params.get('id');

let nom = '';
let moi = null;
let listeCritiques = [];

async function afficherSerie() {
    const reponse = await fetch('/api/tmdb/series/' + id);
    const serie = await reponse.json();

    if (!serie.name) {
        document.querySelector('main').innerHTML = '<h1>Serie introuvable</h1>';
        return;
    }

    const reponseMoi = await fetch('/me');
    moi = await reponseMoi.json();

    if (moi.role == 'user') {
        document.getElementById('form-critique').classList.add('d-none');
        document.getElementById('pas-critique').classList.remove('d-none');
    }

    nom = serie.name;
    document.getElementById('titre').textContent = serie.name;
    document.getElementById('annee').textContent = serie.first_air_date;
    document.getElementById('resume').textContent = serie.overview || 'Pas de description.';
    if (serie.poster_path) {
        document.getElementById('affiche').src = 'https://image.tmdb.org/t/p/w500' + serie.poster_path;
    }

    afficherCategories();
    afficherVotesSerie();
    afficherCritiques();
}

async function afficherCategories() {
    const reponse = await fetch('/api/categories');
    const categories = await reponse.json();

    const select = document.getElementById('categories');
    for (const categorie of categories) {
        select.innerHTML += `<option value="${categorie.id}">${categorie.name}</option>`;
    }
}

function classeBouton(monVote, type) {
    if (monVote == type) {
        return 'btn btn-light btn-sm me-2';
    }
    return 'btn btn-outline-light btn-sm me-2';
}

async function afficherVotesSerie() {
    const reponse = await fetch('/api/series/' + id + '/votes');
    const votes = await reponse.json();

    document.getElementById('votes-serie').innerHTML = `
        <button class="${classeBouton(votes.monVote, 'like')}" onclick="voterSerie('like')">👍 ${votes.likes}</button>
        <button class="${classeBouton(votes.monVote, 'dislike')}" onclick="voterSerie('dislike')">👎 ${votes.dislikes}</button>
    `;
}

async function afficherCritiques() {
    const reponse = await fetch('/api/series/' + id + '/critiques');
    listeCritiques = await reponse.json();

    const liste = document.getElementById('liste');
    liste.innerHTML = '';

    for (const critique of listeCritiques) {
        let texte = critique.pseudo + ' : ' + critique.Note + '/5 - ' + critique.Title + ' - ' + critique.Content;
        if (critique.categorie) {
            texte = texte + ' (' + critique.categorie + ')';
        }
        if (critique.epingle) {
            texte = '📌 ' + texte;
        }

        const li = document.createElement('li');
        li.className = 'list-group-item';
        li.textContent = texte;
        li.insertAdjacentHTML('beforeend', `
            <div class="mt-2">
                <button class="${classeBouton(critique.monVote, 'like')}" onclick="voterCritique(${critique.id}, 'like')">👍 ${critique.likes}</button>
                <button class="${classeBouton(critique.monVote, 'dislike')}" onclick="voterCritique(${critique.id}, 'dislike')">👎 ${critique.dislikes}</button>
            </div>
        `);

        if (critique.id_user == moi.id || moi.role == 'admin') {
            li.insertAdjacentHTML('beforeend', `
                <div class="mt-2">
                    <button class="btn btn-outline-warning btn-sm me-2" onclick="modifierCritique(${critique.id})">Modifier</button>
                    <button class="btn btn-outline-danger btn-sm" onclick="supprimerCritique(${critique.id})">Supprimer</button>
                </div>
            `);
        }
        liste.append(li);
    }
}

async function voterSerie(type) {
    const reponse = await fetch('/api/series/' + id + '/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: type, serie: nom })
    });

    if (reponse.ok) {
        afficherVotesSerie();
    } else {
        window.location = '/';
    }
}

async function voterCritique(idCritique, type) {
    const reponse = await fetch('/api/critiques/' + idCritique + '/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: type })
    });

    if (reponse.ok) {
        afficherCritiques();
    } else {
        window.location = '/';
    }
}

async function modifierCritique(idCritique) {
    let critique = null;
    for (const c of listeCritiques) {
        if (c.id == idCritique) {
            critique = c;
        }
    }

    const titre = prompt('Titre :', critique.Title);
    const contenu = prompt('Ton avis :', critique.Content);
    const note = prompt('Note (1 a 5) :', critique.Note);
    if (!titre || !contenu || !note) {
        return;
    }

    const reponse = await fetch('/api/critiques/' + idCritique, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titre: titre, contenu: contenu, note: note })
    });

    if (reponse.ok) {
        afficherCritiques();
    } else {
        alert(await reponse.text());
    }
}

async function supprimerCritique(idCritique) {
    if (confirm('Supprimer cette critique ?')) {
        await fetch('/api/critiques/' + idCritique, { method: 'DELETE' });
        afficherCritiques();
    }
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
            contenu: form.contenu.value,
            categorie: form.categorie.value
        })
    });

    if (reponse.ok) {
        form.reset();
        afficherCritiques();
    } else {
        alert(await reponse.text());
    }
});

afficherSerie();
