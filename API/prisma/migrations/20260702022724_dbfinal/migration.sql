/*
  Warnings:

  - You are about to drop the column `imagen` on the `ProfessionalProfile` table. All the data in the column will be lost.
  - Added the required column `idUser` to the `AppointmentStatusHistory` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `AppointmentStatusHistory` ADD COLUMN `idUser` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `ProfessionalProfile` DROP COLUMN `imagen`,
    ADD COLUMN `image` VARCHAR(255) NOT NULL DEFAULT 'image-not-found.jpg';

-- CreateTable
CREATE TABLE `CategoryImplant` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `state` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BodyPart` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Implant` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(150) NOT NULL,
    `description` TEXT NOT NULL,
    `imagen` VARCHAR(255) NOT NULL DEFAULT 'image-not-found.jpg',
    `state` BOOLEAN NOT NULL DEFAULT true,
    `basePrice` DECIMAL(10, 2) NOT NULL,
    `idCategoryId` INTEGER NOT NULL,
    `idBodyPart` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AppointmentImplant` (
    `idAppointment` INTEGER NOT NULL,
    `idImplant` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `unitPrice` DECIMAL(10, 2) NOT NULL,

    PRIMARY KEY (`idAppointment`, `idImplant`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AppointmentStatusHistory` ADD CONSTRAINT `AppointmentStatusHistory_idUser_fkey` FOREIGN KEY (`idUser`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Implant` ADD CONSTRAINT `Implant_idCategoryId_fkey` FOREIGN KEY (`idCategoryId`) REFERENCES `CategoryImplant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Implant` ADD CONSTRAINT `Implant_idBodyPart_fkey` FOREIGN KEY (`idBodyPart`) REFERENCES `BodyPart`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AppointmentImplant` ADD CONSTRAINT `AppointmentImplant_idAppointment_fkey` FOREIGN KEY (`idAppointment`) REFERENCES `Appointment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AppointmentImplant` ADD CONSTRAINT `AppointmentImplant_idImplant_fkey` FOREIGN KEY (`idImplant`) REFERENCES `Implant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
