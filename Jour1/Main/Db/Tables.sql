CREATE DATABASE IF NOT EXISTS revieweo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE revieweo;

CREATE TABLE `User` (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pseudo varchar(12) NOT NULL UNIQUE,
    email varchar(255) NOT NULL UNIQUE,
    password varchar(255) NOT NULL ,
    role ENUM('user','critique','admin') NOT NULL DEFAULT 'user'
);

CREATE TABLE `Serie` (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titre varchar(100) NOT NULL
);

CREATE TABLE `Critique` (
    id INT AUTO_INCREMENT PRIMARY KEY,
    Title varchar(50) NOT NULL,
    Content TEXT NOT NULL,
    Note int NOT NULL CHECK (Note BETWEEN 0 AND 5),
    Date_Creation date NOT NULL,
    id_user int NOT NULL,
    id_serie int NOT NULL,
    epingle BOOLEAN NOT NULL DEFAULT FALSE,
    FOREIGN KEY (id_user) REFERENCES `User`(id) ON DELETE CASCADE,
    FOREIGN KEY (id_serie) REFERENCES `Serie`(id) ON DELETE CASCADE
);

CREATE TABLE `Categorie`(

    id int AUTO_INCREMENT PRIMARY KEY ,
    name varchar(50) NOT NULL UNIQUE
);

CREATE TABLE `Like`(
    id_user int NOT NULL,
    id_critique int NOT NULL,
    type ENUM('like','dislike') NOT NULL,
    PRIMARY KEY (id_user,id_critique),
    FOREIGN KEY (id_user) REFERENCES `User`(id) ON DELETE CASCADE,
    FOREIGN KEY (id_critique) REFERENCES `Critique`(id) ON DELETE CASCADE
);

CREATE TABLE `Critique_Categorie` (
    id_critique int NOT NULL,
    id_categorie int NOT NULL,
    PRIMARY KEY (id_critique, id_categorie),
    FOREIGN KEY (id_critique) REFERENCES `Critique`(id) ON DELETE CASCADE,
    FOREIGN KEY (id_categorie) REFERENCES `Categorie`(id) ON DELETE CASCADE
);



CREATE TABLE `Like_Serie`(
    id_user int NOT NULL,
    id_serie int NOT NULL,
    type ENUM('like','dislike') NOT NULL,
    PRIMARY KEY (id_user,id_serie),
    FOREIGN KEY (id_user) REFERENCES `User`(id) ON DELETE CASCADE,
    FOREIGN KEY (id_serie) REFERENCES `Serie`(id) ON DELETE CASCADE
);

INSERT INTO Categorie (name) VALUES ('Drame'), ('Comedie'), ('Action'), ('Thriller'), ('Science-fiction'), ('Animation');
