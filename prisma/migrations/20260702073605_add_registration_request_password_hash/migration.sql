/*
  Warnings:

  - Added the required column `passwordHash` to the `registration_requests` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "registration_requests" ADD COLUMN     "passwordHash" TEXT NOT NULL;
