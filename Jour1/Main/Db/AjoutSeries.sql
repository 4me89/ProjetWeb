-- A lancer UNE fois sur la base deja creee (ajoute les series + le lien critique -> serie)
USE revieweo;

CREATE TABLE IF NOT EXISTS `Serie` (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titre varchar(100) NOT NULL UNIQUE
);

INSERT IGNORE INTO `Serie` (id, titre) VALUES
    (1, 'You'),
    (2, 'The Boys'),
    (3, 'Dexter');

ALTER TABLE `Critique`
    ADD COLUMN id_serie int NOT NULL,
    ADD FOREIGN KEY (id_serie) REFERENCES `Serie`(id) ON DELETE CASCADE;
