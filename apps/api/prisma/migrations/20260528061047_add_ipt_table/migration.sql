-- CreateTable
CREATE TABLE `ipt` (
    `an` VARCHAR(191) NOT NULL,
    `admdate` DATETIME(3) NULL,
    `dchdate` DATETIME(3) NULL,
    `pdx` VARCHAR(191) NULL,

    PRIMARY KEY (`an`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
