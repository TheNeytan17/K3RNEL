/*
  Warnings:

  - The values [PROFESIONAL] on the enum `User_role` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterTable
ALTER TABLE `User` MODIFY `role` ENUM('USER', 'ADMIN', 'PROFESSIONAL') NOT NULL DEFAULT 'USER';
