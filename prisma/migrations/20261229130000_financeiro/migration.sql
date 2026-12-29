ALTER TABLE `Purchase` ADD COLUMN `deducted` JSON NULL, ADD COLUMN `completedAt` DATETIME(3) NULL;
UPDATE `Purchase` SET `completedAt`=`createdAt` WHERE `status`='Concluído';
CREATE TABLE `Expense` (
 `id` INTEGER NOT NULL AUTO_INCREMENT,
 `description` VARCHAR(191) NOT NULL,
 `amount` INTEGER NOT NULL,
 `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
