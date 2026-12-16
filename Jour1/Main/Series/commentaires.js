const serieId = document.querySelector('main').dataset.serieId;
const url = '/api/series/' + serieId + '/critiques';
const liste = document.getElementById('liste');
const form = document.getElementById('form-critique');
const message = document.getElementById('message');

async function chargerCritiques() {
    const res = await fetch(url);
    const critiques = await res.json();

    liste.innerHTML = '';
    for (const c of critiques) {
        const li = document.createElement('li');
        li.className = 'list-group-item';
        li.textContent = c.pseudo + ' ' + '★'.repeat(c.Note) + ' : ' + c.Title + ' - ' + c.Content;
        liste.append(li);
    }
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            titre: form.titre.value,
            note: form.note.value,
            contenu: form.contenu.value
        })
    });
    const data = await res.json();

    if (res.ok) {
        message.textContent = 'Critique publiée !';
        form.reset();
        chargerCritiques();
    } else {
        message.textContent = data.erreur;
    }
});

chargerCritiques();
