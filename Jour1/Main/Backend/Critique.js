const db = require('./db');

const LIKES = "(SELECT COUNT(*) FROM `Like` WHERE id_critique = c.id AND type = 'like') AS likes, "
    + "(SELECT COUNT(*) FROM `Like` WHERE id_critique = c.id AND type = 'dislike') AS dislikes ";

class Critique {

    static async lister() {
        const sql = "SELECT c.id, c.Title, c.Content, c.Note, c.epingle, c.id_serie, "
            + "s.titre AS serie, u.pseudo, cat.name AS categorie, " + LIKES
            + "FROM Critique c "
            + "JOIN `User` u ON u.id = c.id_user "
            + "JOIN Serie s ON s.id = c.id_serie "
            + "LEFT JOIN Critique_Categorie cc ON cc.id_critique = c.id "
            + "LEFT JOIN Categorie cat ON cat.id = cc.id_categorie "
            + "ORDER BY c.epingle DESC, c.id DESC";

        const [critiques] = await db.query(sql);
        return critiques;
    }

    static async listerParSerie(idSerie, idUser) {
        const sql = "SELECT c.id, c.id_user, c.Title, c.Content, c.Note, c.epingle, u.pseudo, cat.name AS categorie, " + LIKES + ", "
            + "(SELECT type FROM `Like` WHERE id_critique = c.id AND id_user = ?) AS monVote "
            + "FROM Critique c "
            + "JOIN `User` u ON u.id = c.id_user "
            + "LEFT JOIN Critique_Categorie cc ON cc.id_critique = c.id "
            + "LEFT JOIN Categorie cat ON cat.id = cc.id_categorie "
            + "WHERE c.id_serie = ? ORDER BY c.epingle DESC, c.id DESC";

        const [critiques] = await db.query(sql, [idUser, idSerie]);
        return critiques;
    }

    static async listerParUser(idUser) {
        const sql = "SELECT c.Title, c.Note, c.Date_Creation, c.id_serie, s.titre AS serie, " + LIKES
            + "FROM Critique c "
            + "JOIN Serie s ON s.id = c.id_serie "
            + "WHERE c.id_user = ? ORDER BY c.id DESC";

        const [critiques] = await db.query(sql, [idUser]);
        return critiques;
    }

    static async auteur(id) {
        const [critiques] = await db.query('SELECT id_user FROM Critique WHERE id = ?', [id]);
        if (critiques.length == 0) {
            return null;
        }
        return critiques[0].id_user;
    }

    static async creer(titre, contenu, note, idUser, idSerie, nomSerie, idCategorie) {
        await db.query('INSERT IGNORE INTO Serie (id, titre) VALUES (?, ?)', [idSerie, nomSerie]);
        const [resultat] = await db.query(
            'INSERT INTO Critique (Title, Content, Note, Date_Creation, id_user, id_serie) VALUES (?, ?, ?, CURDATE(), ?, ?)',
            [titre, contenu, note, idUser, idSerie]
        );
        if (idCategorie) {
            await db.query('INSERT INTO Critique_Categorie (id_critique, id_categorie) VALUES (?, ?)', [resultat.insertId, idCategorie]);
        }
    }

    static async modifier(id, titre, contenu, note) {
        await db.query('UPDATE Critique SET Title = ?, Content = ?, Note = ? WHERE id = ?', [titre, contenu, note, id]);
    }

    static async supprimer(id) {
        await db.query('DELETE FROM Critique WHERE id = ?', [id]);
    }

    static async epingler(id) {
        await db.query('UPDATE Critique SET epingle = NOT epingle WHERE id = ?', [id]);
    }
}

module.exports = Critique;
