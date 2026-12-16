async function afficherSeries() {
    const reponse = await fetch('/api/tmdb/populaires');
    const series = await reponse.json();

    const zone = document.getElementById('series');

    for (const serie of series) {
        zone.innerHTML += `
            <div class="col-6 col-md-3">
                <a href="/Series/serie.html?id=${serie.id}" class="text-light text-decoration-none">
                    <img src="https://image.tmdb.org/t/p/w342${serie.poster_path}" class="img-fluid rounded">
                    <p>${serie.name}</p>
                </a>
            </div>
        `;
    }
}

afficherSeries();
