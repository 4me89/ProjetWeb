async function afficherUsers() {
    const reponse = await fetch('/api/admin/users');
    const users = await reponse.json();

    const tableau = document.getElementById('users');
    tableau.innerHTML = '';

    for (const user of users) {
        const ligne = tableau.insertRow();
        ligne.insertCell().textContent = user.pseudo;
        ligne.insertCell().textContent = user.email;
        ligne.insertCell().innerHTML = `
            <select class="form-select form-select-sm" onchange="changerRole(${user.id}, this.value)">
                <option value="user">user</option>
                <option value="critique">critique</option>
                <option value="admin">admin</option>
            </select>
        `;
        ligne.insertCell().innerHTML = `<button class="btn btn-danger btn-sm" onclick="supprimerUser(${user.id})">Supprimer</button>`;
        ligne.querySelector('select').value = user.role;
    }
}

async function afficherCritiques() {
    const reponse = await fetch('/api/critiques');
    const critiques = await reponse.json();

    const tableau = document.getElementById('critiques');
    tableau.innerHTML = '';

    for (const critique of critiques) {
        let texte = 'Epingler';
        if (critique.epingle) {
            texte = 'Desepingler';
        }

        const ligne = tableau.insertRow();
        ligne.insertCell().textContent = critique.serie;
        ligne.insertCell().textContent = critique.Title;
        ligne.insertCell().textContent = critique.pseudo;
        ligne.insertCell().innerHTML = `
            <button class="btn btn-outline-warning btn-sm" onclick="epingler(${critique.id})">${texte}</button>
            <button class="btn btn-danger btn-sm" onclick="supprimerCritique(${critique.id})">Supprimer</button>
        `;
    }
}

async function changerRole(id, role) {
    const reponse = await fetch('/api/admin/users/' + id + '/role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: role })
    });

    if (!reponse.ok) {
        alert(await reponse.text());
        afficherUsers();
    }
}

async function supprimerUser(id) {
    if (confirm('Supprimer cet utilisateur ?')) {
        await fetch('/api/admin/users/' + id, { method: 'DELETE' });
        afficherUsers();
        afficherCritiques();
    }
}

async function epingler(id) {
    await fetch('/api/admin/critiques/' + id + '/epingle', { method: 'POST' });
    afficherCritiques();
}

async function supprimerCritique(id) {
    if (confirm('Supprimer cette critique ?')) {
        await fetch('/api/critiques/' + id, { method: 'DELETE' });
        afficherCritiques();
    }
}

afficherUsers();
afficherCritiques();
