-- AlterEnum
ALTER TYPE "FeeStatus" ADD VALUE 'PARTIAL';

-- AlterTable
ALTER TABLE "student_batches" ADD COLUMN     "deactivatedAt" TIMESTAMP(3),
ADD COLUMN     "deactivatedBy" INTEGER,
ADD COLUMN     "deactivationReason" TEXT;
