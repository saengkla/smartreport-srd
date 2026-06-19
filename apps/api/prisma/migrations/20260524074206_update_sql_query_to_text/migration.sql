/*
  Warnings:

  - You are about to drop the column `description` on the `reporttemplate` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `reporttemplate` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `reporttemplate` DROP COLUMN `description`,
    DROP COLUMN `updatedAt`,
    ADD COLUMN `comment` VARCHAR(191) NULL,
    ADD COLUMN `minRole` VARCHAR(191) NOT NULL DEFAULT 'General Personnel',
    ADD COLUMN `queryParams` VARCHAR(191) NULL,
    ADD COLUMN `template` VARCHAR(191) NULL;
