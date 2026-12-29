ALTER TABLE `Store` MODIFY `about` VARCHAR(191) NOT NULL DEFAULT 'Fornecedor oficial do Estado de Roraima';
UPDATE `Store` SET `about`='Fornecedor oficial do Estado de Roraima' WHERE `id`=1 AND `about`='Fornecedora autorizada Havaianas.';
