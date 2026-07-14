/*
  Warnings:

  - You are about to drop the `ProfesionalProfile` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `Appointment` DROP FOREIGN KEY `Appointment_idProfesional_fkey`;

-- DropForeignKey
ALTER TABLE `ProfesionalProfile` DROP FOREIGN KEY `ProfesionalProfile_idUser_fkey`;

-- DropForeignKey
ALTER TABLE `Review` DROP FOREIGN KEY `Review_idProfesional_fkey`;

-- DropForeignKey
ALTER TABLE `Service` DROP FOREIGN KEY `Service_idProfesional_fkey`;

-- DropForeignKey
ALTER TABLE `professional_specialty` DROP FOREIGN KEY `professional_specialty_profesionalId_fkey`;

-- DropIndex
DROP INDEX `Appointment_idProfesional_fkey` ON `Appointment`;

-- DropIndex
DROP INDEX `Review_idProfesional_fkey` ON `Review`;

-- DropIndex
DROP INDEX `Service_idProfesional_fkey` ON `Service`;

-- DropTable
DROP TABLE `ProfesionalProfile`;

-- CreateTable
CREATE TABLE `ProfessionalProfile` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `idUser` INTEGER NOT NULL,
    `title` VARCHAR(100) NOT NULL,
    `description` TEXT NOT NULL,
    `yearOfExp` INTEGER NOT NULL,
    `mode` ENUM('PRESENTIAL', 'VIRTUAL', 'HYBRID') NOT NULL DEFAULT 'PRESENTIAL',
    `address` VARCHAR(255) NOT NULL,
    `hourlyRate` DECIMAL(10, 2) NOT NULL,
    `disponibility` BOOLEAN NOT NULL DEFAULT true,
    `imagen` VARCHAR(255) NOT NULL DEFAULT 'image-not-found.jpg',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ProfessionalProfile_idUser_key`(`idUser`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ProfessionalProfile` ADD CONSTRAINT `ProfessionalProfile_idUser_fkey` FOREIGN KEY (`idUser`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Service` ADD CONSTRAINT `Service_idProfesional_fkey` FOREIGN KEY (`idProfesional`) REFERENCES `ProfessionalProfile`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `professional_specialty` ADD CONSTRAINT `professional_specialty_profesionalId_fkey` FOREIGN KEY (`profesionalId`) REFERENCES `ProfessionalProfile`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Appointment` ADD CONSTRAINT `Appointment_idProfesional_fkey` FOREIGN KEY (`idProfesional`) REFERENCES `ProfessionalProfile`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Review` ADD CONSTRAINT `Review_idProfesional_fkey` FOREIGN KEY (`idProfesional`) REFERENCES `ProfessionalProfile`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
