async function afficherPseudo() {
    const reponse = await fetch('/me');
    const user = await reponse.json();
    document.getElementById('pseudo').textContent = user.pseudo;

    const lienAdmin = document.getElementById('lien-admin');
    if (lienAdmin && user.role == 'admin') {
        lienAdmin.classList.remove('d-none');
    }

    const lienDashboard = document.getElementById('lien-dashboard');
    if (lienDashboard && user.role != 'user') {
        lienDashboard.classList.remove('d-none');
    }

    const bienvenue = document.getElementById('bienvenue');
    if (bienvenue && window.location.search == '?bienvenue') {
        bienvenue.textContent = 'Bonjour ' + user.pseudo + ' !';
        bienvenue.classList.remove('d-none');
        history.replaceState(null, '', '/Main.html');
    }
}

afficherPseudo();
