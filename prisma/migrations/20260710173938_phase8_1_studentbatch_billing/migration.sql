/*
  Warnings:

  - You are about to drop the column `studentId` on the `fee_records` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[studentBatchId,month,year]` on the table `fee_records` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `studentBatchId` to the `fee_records` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "fee_records" DROP CONSTRAINT "fee_records_studentId_fkey";

-- DropIndex
DROP INDEX "fee_records_studentId_month_year_key";

-- AlterTable
ALTER TABLE "fee_records" DROP COLUMN "studentId",
ADD COLUMN     "studentBatchId" INTEGER NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "fee_records_studentBatchId_month_year_key" ON "fee_records"("studentBatchId", "month", "year");

-- AddForeignKey
ALTER TABLE "fee_records" ADD CONSTRAINT "fee_records_studentBatchId_fkey" FOREIGN KEY ("studentBatchId") REFERENCES "student_batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
