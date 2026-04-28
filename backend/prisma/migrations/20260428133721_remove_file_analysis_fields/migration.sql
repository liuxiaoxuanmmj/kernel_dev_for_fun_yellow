/*
  Warnings:

  - You are about to drop the column `analysis_result` on the `file_analysis` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `file_analysis` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "file_analysis" DROP COLUMN "analysis_result",
DROP COLUMN "updated_at";
