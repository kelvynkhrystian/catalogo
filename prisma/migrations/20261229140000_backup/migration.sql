-- CreateTable
CREATE TABLE `BackupSchedule` (
    `id` INTEGER NOT NULL,
    `days` INTEGER NOT NULL DEFAULT 1,
    `keep` INTEGER NOT NULL DEFAULT 7,
    `nextRun` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `failed` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Snapshot` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `created` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `products` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SnapshotPart` (
    `snapshotId` INTEGER NOT NULL,
    `part` INTEGER NOT NULL,
    `data` LONGBLOB NOT NULL,

    PRIMARY KEY (`snapshotId`, `part`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `SnapshotPart` ADD CONSTRAINT `SnapshotPart_snapshotId_fkey` FOREIGN KEY (`snapshotId`) REFERENCES `Snapshot`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO BackupSchedule (id, nextRun) VALUES (1, UTC_TIMESTAMP(3));
