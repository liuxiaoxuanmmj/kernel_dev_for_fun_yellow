/*
  Warnings:

  - Added the required column `updatedAt` to the `Project` table with a default value. This will be used for existing rows.

*/
-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT now();
