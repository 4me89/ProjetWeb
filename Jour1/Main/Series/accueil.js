async function afficherSeries(url) {
    const reponse = await fetch(url);
    const series = await reponse.json();

    const zone = document.getElementById('series');
    zone.innerHTML = '';

    if (series.length == 0) {
        zone.innerHTML = '<p>Aucune série trouvée.</p>';
        return;
    }

    for (const serie of series) {
        if (!serie.poster_path) {
            continue;
        }

        const colonne = document.createElement('div');
        colonne.className = 'col-6 col-md-3';
        colonne.innerHTML = `
            <a href="/Series/serie.html?id=${serie.id}" class="text-light text-decoration-none">
                <img src="https://image.tmdb.org/t/p/w342${serie.poster_path}" class="img-fluid rounded">
                <p></p>
            </a>
        `;
        colonne.querySelector('p').textContent = serie.name;
        colonne.querySelector('img').alt = serie.name;
        zone.append(colonne);
    }
}

const formRecherche = document.getElementById('form-recherche');

formRecherche.addEventListener('submit', (event) => {
    event.preventDefault();
    const recherche = formRecherche.recherche.value.trim();

    if (recherche == '') {
        document.getElementById('titre-liste').textContent = 'Séries populaires';
        afficherSeries('/api/tmdb/populaires');
    } else {
        document.getElementById('titre-liste').textContent = 'Résultats pour "' + recherche + '"';
        afficherSeries('/api/tmdb/recherche?q=' + encodeURIComponent(recherche));
    }
});

afficherSeries('/api/tmdb/populaires');
