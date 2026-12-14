-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "vector";

-- AlterTable
ALTER TABLE "approved_school_info" ADD COLUMN "embedding" vector(768);
