async function afficherDashboard() {
    const reponse = await fetch('/api/mes-critiques');
    const critiques = await reponse.json();

    const tableau = document.getElementById('critiques');
    let totalLikes = 0;
    let totalNotes = 0;

    for (const critique of critiques) {
        totalLikes = totalLikes + critique.likes;
        totalNotes = totalNotes + critique.Note;

        const ligne = tableau.insertRow();
        ligne.insertCell().innerHTML = `<a href="/Series/serie.html?id=${critique.id_serie}"></a>`;
        ligne.querySelector('a').textContent = critique.serie;
        ligne.insertCell().textContent = critique.Title;
        ligne.insertCell().textContent = critique.Note + '/5';
        ligne.insertCell().textContent = new Date(critique.Date_Creation).toLocaleDateString('fr-FR');
        ligne.insertCell().textContent = critique.likes;
        ligne.insertCell().textContent = critique.dislikes;
    }

    document.getElementById('nb-critiques').textContent = critiques.length;
    document.getElementById('nb-likes').textContent = totalLikes;

    if (critiques.length > 0) {
        document.getElementById('moyenne').textContent = (totalNotes / critiques.length).toFixed(1) + '/5';
    }
}

afficherDashboard();
