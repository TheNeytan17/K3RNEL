/*
  Warnings:

  - You are about to drop the column `idProfesional` on the `Appointment` table. All the data in the column will be lost.
  - You are about to drop the column `profesionalComment` on the `Appointment` table. All the data in the column will be lost.
  - You are about to drop the column `idBodyPart` on the `Implant` table. All the data in the column will be lost.
  - You are about to drop the column `idCategoryId` on the `Implant` table. All the data in the column will be lost.
  - You are about to drop the column `imagen` on the `Implant` table. All the data in the column will be lost.
  - You are about to drop the column `disponibility` on the `ProfessionalProfile` table. All the data in the column will be lost.
  - You are about to drop the column `yearOfExp` on the `ProfessionalProfile` table. All the data in the column will be lost.
  - You are about to drop the column `idProfesional` on the `Review` table. All the data in the column will be lost.
  - You are about to drop the column `idProfesional` on the `Service` table. All the data in the column will be lost.
  - The primary key for the `professional_specialty` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `especialidadId` on the `professional_specialty` table. All the data in the column will be lost.
  - You are about to drop the column `profesionalId` on the `professional_specialty` table. All the data in the column will be lost.
  - The primary key for the `service_specialty` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `especialidadId` on the `service_specialty` table. All the data in the column will be lost.
  - You are about to drop the column `servicioId` on the `service_specialty` table. All the data in the column will be lost.
  - You are about to drop the `CategoryImplant` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `idProfessional` to the `Appointment` table without a default value. This is not possible if the table is not empty.
  - Added the required column `bodyPartId` to the `Implant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `categoryId` to the `Implant` table without a default value. This is not possible if the table is not empty.
  - Added the required column `yearsOfExperience` to the `ProfessionalProfile` table without a default value. This is not possible if the table is not empty.
  - Added the required column `idProfessional` to the `Review` table without a default value. This is not possible if the table is not empty.
  - Added the required column `idProfessional` to the `Service` table without a default value. This is not possible if the table is not empty.
  - Added the required column `professionalId` to the `professional_specialty` table without a default value. This is not possible if the table is not empty.
  - Added the required column `specialtyId` to the `professional_specialty` table without a default value. This is not possible if the table is not empty.
  - Added the required column `serviceId` to the `service_specialty` table without a default value. This is not possible if the table is not empty.
  - Added the required column `specialtyId` to the `service_specialty` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `Appointment` DROP FOREIGN KEY `Appointment_idProfesional_fkey`;

-- DropForeignKey
ALTER TABLE `Implant` DROP FOREIGN KEY `Implant_idBodyPart_fkey`;

-- DropForeignKey
ALTER TABLE `Implant` DROP FOREIGN KEY `Implant_idCategoryId_fkey`;

-- DropForeignKey
ALTER TABLE `Review` DROP FOREIGN KEY `Review_idProfesional_fkey`;

-- DropForeignKey
ALTER TABLE `Service` DROP FOREIGN KEY `Service_idProfesional_fkey`;

-- DropForeignKey
ALTER TABLE `professional_specialty` DROP FOREIGN KEY `professional_specialty_especialidadId_fkey`;

-- DropForeignKey
ALTER TABLE `professional_specialty` DROP FOREIGN KEY `professional_specialty_profesionalId_fkey`;

-- DropForeignKey
ALTER TABLE `service_specialty` DROP FOREIGN KEY `service_specialty_especialidadId_fkey`;

-- DropForeignKey
ALTER TABLE `service_specialty` DROP FOREIGN KEY `service_specialty_servicioId_fkey`;

-- DropIndex
DROP INDEX `Appointment_idProfesional_fkey` ON `Appointment`;

-- DropIndex
DROP INDEX `Implant_idBodyPart_fkey` ON `Implant`;

-- DropIndex
DROP INDEX `Implant_idCategoryId_fkey` ON `Implant`;

-- DropIndex
DROP INDEX `Review_idProfesional_fkey` ON `Review`;

-- DropIndex
DROP INDEX `Service_idProfesional_fkey` ON `Service`;

-- DropIndex
DROP INDEX `professional_specialty_especialidadId_fkey` ON `professional_specialty`;

-- DropIndex
DROP INDEX `service_specialty_especialidadId_fkey` ON `service_specialty`;

-- AlterTable
ALTER TABLE `Appointment` DROP COLUMN `idProfesional`,
    DROP COLUMN `profesionalComment`,
    ADD COLUMN `idProfessional` INTEGER NOT NULL,
    ADD COLUMN `professionalComment` VARCHAR(255) NULL;

-- AlterTable
ALTER TABLE `Implant` DROP COLUMN `idBodyPart`,
    DROP COLUMN `idCategoryId`,
    DROP COLUMN `imagen`,
    ADD COLUMN `bodyPartId` INTEGER NOT NULL,
    ADD COLUMN `categoryId` INTEGER NOT NULL,
    ADD COLUMN `image` VARCHAR(255) NOT NULL DEFAULT 'image-not-found.jpg';

-- AlterTable
ALTER TABLE `ProfessionalProfile` DROP COLUMN `disponibility`,
    DROP COLUMN `yearOfExp`,
    ADD COLUMN `isAvailable` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `yearsOfExperience` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `Review` DROP COLUMN `idProfesional`,
    ADD COLUMN `idProfessional` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `Service` DROP COLUMN `idProfesional`,
    ADD COLUMN `idProfessional` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `professional_specialty` DROP PRIMARY KEY,
    DROP COLUMN `especialidadId`,
    DROP COLUMN `profesionalId`,
    ADD COLUMN `professionalId` INTEGER NOT NULL,
    ADD COLUMN `specialtyId` INTEGER NOT NULL,
    ADD PRIMARY KEY (`professionalId`, `specialtyId`);

-- AlterTable
ALTER TABLE `service_specialty` DROP PRIMARY KEY,
    DROP COLUMN `especialidadId`,
    DROP COLUMN `servicioId`,
    ADD COLUMN `serviceId` INTEGER NOT NULL,
    ADD COLUMN `specialtyId` INTEGER NOT NULL,
    ADD PRIMARY KEY (`serviceId`, `specialtyId`);

-- DropTable
DROP TABLE `CategoryImplant`;

-- CreateTable
CREATE TABLE `ImplantCategory` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `state` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Service` ADD CONSTRAINT `Service_idProfessional_fkey` FOREIGN KEY (`idProfessional`) REFERENCES `ProfessionalProfile`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_specialty` ADD CONSTRAINT `service_specialty_serviceId_fkey` FOREIGN KEY (`serviceId`) REFERENCES `Service`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_specialty` ADD CONSTRAINT `service_specialty_specialtyId_fkey` FOREIGN KEY (`specialtyId`) REFERENCES `Specialty`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `professional_specialty` ADD CONSTRAINT `professional_specialty_professionalId_fkey` FOREIGN KEY (`professionalId`) REFERENCES `ProfessionalProfile`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `professional_specialty` ADD CONSTRAINT `professional_specialty_specialtyId_fkey` FOREIGN KEY (`specialtyId`) REFERENCES `Specialty`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Appointment` ADD CONSTRAINT `Appointment_idProfessional_fkey` FOREIGN KEY (`idProfessional`) REFERENCES `ProfessionalProfile`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Review` ADD CONSTRAINT `Review_idProfessional_fkey` FOREIGN KEY (`idProfessional`) REFERENCES `ProfessionalProfile`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Implant` ADD CONSTRAINT `Implant_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `ImplantCategory`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Implant` ADD CONSTRAINT `Implant_bodyPartId_fkey` FOREIGN KEY (`bodyPartId`) REFERENCES `BodyPart`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
