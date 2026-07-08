/*
  Warnings:

  - You are about to drop the column `date` on the `performances` table. All the data in the column will be lost.
  - You are about to drop the column `metric` on the `performances` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `performances` table. All the data in the column will be lost.
  - You are about to drop the column `recordedBy` on the `performances` table. All the data in the column will be lost.
  - You are about to drop the column `value` on the `performances` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[studentId,coachId,evaluationDate]` on the table `performances` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `coachId` to the `performances` table without a default value. This is not possible if the table is not empty.
  - Added the required column `discipline` to the `performances` table without a default value. This is not possible if the table is not empty.
  - Added the required column `evaluationDate` to the `performances` table without a default value. This is not possible if the table is not empty.
  - Added the required column `fitness` to the `performances` table without a default value. This is not possible if the table is not empty.
  - Added the required column `punctuality` to the `performances` table without a default value. This is not possible if the table is not empty.
  - Added the required column `technique` to the `performances` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "performances" DROP COLUMN "date",
DROP COLUMN "metric",
DROP COLUMN "notes",
DROP COLUMN "recordedBy",
DROP COLUMN "value",
ADD COLUMN     "coachId" INTEGER NOT NULL,
ADD COLUMN     "discipline" INTEGER NOT NULL,
ADD COLUMN     "evaluationDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "fitness" INTEGER NOT NULL,
ADD COLUMN     "punctuality" INTEGER NOT NULL,
ADD COLUMN     "remarks" TEXT,
ADD COLUMN     "technique" INTEGER NOT NULL;

-- CreateIndex
CREATE INDEX "performances_studentId_idx" ON "performances"("studentId");

-- CreateIndex
CREATE INDEX "performances_coachId_idx" ON "performances"("coachId");

-- CreateIndex
CREATE UNIQUE INDEX "performances_studentId_coachId_evaluationDate_key" ON "performances"("studentId", "coachId", "evaluationDate");

-- AddForeignKey
ALTER TABLE "performances" ADD CONSTRAINT "performances_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "coaches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
