CREATE TABLE Category (slug VARCHAR(191) NOT NULL PRIMARY KEY, name VARCHAR(191) NOT NULL, UNIQUE INDEX Category_name_key(name)) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
INSERT INTO Category (slug,name) VALUES ('feminino','Feminino'),('masculino','Masculino'),('infantil','Infantil');
