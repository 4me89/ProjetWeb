const serieId = document.querySelector('main').dataset.serieId;
const url = '/api/series/' + serieId + '/critiques';
const liste = document.getElementById('liste');
const form = document.getElementById('form-critique');
const message = document.getElementById('message');
let user = null;
async function chargerUtilisateur() {
    const res = await fetch('/me');
    if (res.ok) {
        user = await res.json();
    }
}
async function chargerCritiques() {
    const res = await fetch(url);
    const critiques = await res.json();
    if (!res.ok) {
        message.textContent = critiques.erreur;
        return;
    }
    liste.innerHTML = '';
    for (const c of critiques) {
        const li = document.createElement('li');
        li.className = 'list-group-item';
        li.textContent = c.pseudo + ' ' + '★'.repeat(c.Note)
            + ' : ' + c.Title + ' - ' + c.Content;
        if (user && (user.id === c.id_user || user.role === 'admin')) {
            const modifier = document.createElement('button');
            modifier.textContent = 'Modifier';
            modifier.className = 'btn btn-warning ms-2';
            modifier.onclick = () => modifierCritique(c);
            const supprimer = document.createElement('button');
            supprimer.textContent = 'Supprimer';
            supprimer.className = 'btn btn-danger ms-2';
            supprimer.onclick = () => supprimerCritique(c.id);
            li.append(modifier, supprimer);
        }
        liste.append(li);
    }
}
async function modifierCritique(c) {
    const titre = prompt('Nouveau titre :', c.Title);
    if (titre === null) return;
    const contenu = prompt('Nouvelle critique :', c.Content);
    if (contenu === null) return;
    const note = prompt('Nouvelle note sur 5 :', c.Note);
    if (note === null) return;
    const res = await fetch('/api/critiques/' + c.id, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titre, contenu, note })
    });
    const data = await res.json();
    if (res.ok) {
        message.textContent = 'Critique modifiee !';
        chargerCritiques();
    } else {
        message.textContent = data.erreur;
    }
}
async function supprimerCritique(id) {
    if (!confirm('Supprimer cette critique ?')) return;
    const res = await fetch('/api/critiques/' + id, {
        method: 'DELETE'
    });
    const data = await res.json();
    if (res.ok) {
        message.textContent = 'Critique supprimee !';
        chargerCritiques();
    } else {
        message.textContent = data.erreur;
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
chargerUtilisateur().then(chargerCritiques);