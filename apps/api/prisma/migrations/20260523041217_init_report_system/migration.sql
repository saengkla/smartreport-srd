/*
  Warnings:

  - You are about to drop the column `code` on the `department` table. All the data in the column will be lost.
  - You are about to drop the column `department` on the `reporttemplate` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `reporttemplate` table. All the data in the column will be lost.
  - You are about to drop the column `canAccessSecret` on the `user` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `user` table. All the data in the column will be lost.
  - You are about to drop the column `fullName` on the `user` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `user` table. All the data in the column will be lost.
  - You are about to drop the column `refreshToken` on the `user` table. All the data in the column will be lost.
  - You are about to alter the column `role` on the `user` table. The data in that column could be lost. The data in that column will be cast from `Enum(EnumId(1))` to `VarChar(191)`.
  - You are about to drop the `auditlog` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `report` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[name]` on the table `Department` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `departmentId` to the `ReportTemplate` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `auditlog` DROP FOREIGN KEY `AuditLog_userId_fkey`;

-- DropForeignKey
ALTER TABLE `report` DROP FOREIGN KEY `Report_createdById_fkey`;

-- DropForeignKey
ALTER TABLE `report` DROP FOREIGN KEY `Report_departmentId_fkey`;

-- DropIndex
DROP INDEX `Department_code_key` ON `department`;

-- AlterTable
ALTER TABLE `department` DROP COLUMN `code`;

-- AlterTable
ALTER TABLE `reporttemplate` DROP COLUMN `department`,
    DROP COLUMN `isActive`,
    ADD COLUMN `departmentId` INTEGER NOT NULL,
    MODIFY `description` TEXT NULL;

-- AlterTable
ALTER TABLE `user` DROP COLUMN `canAccessSecret`,
    DROP COLUMN `createdAt`,
    DROP COLUMN `fullName`,
    DROP COLUMN `isActive`,
    DROP COLUMN `refreshToken`,
    MODIFY `role` VARCHAR(191) NOT NULL DEFAULT 'user';

-- DropTable
DROP TABLE `auditlog`;

-- DropTable
DROP TABLE `report`;

-- CreateIndex
CREATE UNIQUE INDEX `Department_name_key` ON `Department`(`name`);

-- AddForeignKey
ALTER TABLE `ReportTemplate` ADD CONSTRAINT `ReportTemplate_departmentId_fkey` FOREIGN KEY (`departmentId`) REFERENCES `Department`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
