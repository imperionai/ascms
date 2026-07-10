/*
  Warnings:

  - You are about to drop the column `batchId` on the `registration_requests` table. All the data in the column will be lost.
  - You are about to drop the column `sportId` on the `registration_requests` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "registration_requests" DROP CONSTRAINT "registration_requests_batchId_fkey";

-- DropForeignKey
ALTER TABLE "registration_requests" DROP CONSTRAINT "registration_requests_sportId_fkey";

-- AlterTable
ALTER TABLE "registration_requests" DROP COLUMN "batchId",
DROP COLUMN "sportId";

-- CreateTable
CREATE TABLE "registration_batch_selections" (
    "id" SERIAL NOT NULL,
    "registrationRequestId" INTEGER NOT NULL,
    "batchId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registration_batch_selections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "registration_batch_selections_registrationRequestId_batchId_key" ON "registration_batch_selections"("registrationRequestId", "batchId");

-- AddForeignKey
ALTER TABLE "registration_batch_selections" ADD CONSTRAINT "registration_batch_selections_registrationRequestId_fkey" FOREIGN KEY ("registrationRequestId") REFERENCES "registration_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registration_batch_selections" ADD CONSTRAINT "registration_batch_selections_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
