let toutesLesCritiques = [];

async function chargerCritiques() {
    const reponse = await fetch('/api/critiques');
    toutesLesCritiques = await reponse.json();
    afficherCritiques();
}

async function chargerCategories() {
    const reponse = await fetch('/api/categories');
    const categories = await reponse.json();

    const select = document.getElementById('filtre-categorie');
    for (const categorie of categories) {
        select.innerHTML += `<option value="${categorie.name}">${categorie.name}</option>`;
    }
}

function afficherCritiques() {
    const recherche = document.getElementById('recherche').value.toLowerCase();
    const categorie = document.getElementById('filtre-categorie').value;
    const note = document.getElementById('filtre-note').value;

    const zone = document.getElementById('critiques');
    zone.innerHTML = '';
    let nombre = 0;

    for (const critique of toutesLesCritiques) {
        const texte = (critique.serie + ' ' + critique.Title + ' ' + critique.pseudo).toLowerCase();

        if (!texte.includes(recherche)) {
            continue;
        }
        if (categorie != '' && critique.categorie != categorie) {
            continue;
        }
        if (critique.Note < note) {
            continue;
        }

        const carte = document.createElement('div');
        carte.className = 'card mb-3';
        carte.innerHTML = `
            <div class="card-body">
                <h5 class="card-title"></h5>
                <h6 class="card-subtitle mb-2 text-secondary"></h6>
                <p class="card-text"></p>
                <p class="mb-2">👍 ${critique.likes} 👎 ${critique.dislikes}</p>
                <a href="/Series/serie.html?id=${critique.id_serie}" class="btn btn-danger btn-sm">Voir la serie</a>
            </div>
        `;

        let titre = critique.Title + ' - ' + critique.Note + '/5';
        if (critique.epingle) {
            titre = '📌 ' + titre;
        }

        let infos = critique.serie + ' - par ' + critique.pseudo;
        if (critique.categorie) {
            infos = infos + ' - ' + critique.categorie;
        }

        carte.querySelector('.card-title').textContent = titre;
        carte.querySelector('.card-subtitle').textContent = infos;
        carte.querySelector('.card-text').textContent = critique.Content;

        zone.append(carte);
        nombre++;
    }

    document.getElementById('compteur').textContent = nombre + ' critique(s)';
}

document.getElementById('recherche').addEventListener('input', afficherCritiques);
document.getElementById('filtre-categorie').addEventListener('change', afficherCritiques);
document.getElementById('filtre-note').addEventListener('change', afficherCritiques);

chargerCategories();
chargerCritiques();
