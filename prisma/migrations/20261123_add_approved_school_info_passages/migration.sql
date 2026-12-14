-- CreateTable
CREATE TABLE "approved_school_info_passages" (
    "id" TEXT NOT NULL,
    "infoId" TEXT NOT NULL,
    "heading" TEXT,
    "content" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "tokenCount" INTEGER,
    "contentHash" TEXT NOT NULL,
    "embedding" vector(768),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "approved_school_info_passages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "approved_school_info_passages_infoId_idx" ON "approved_school_info_passages"("infoId");

-- CreateIndex
CREATE INDEX "approved_school_info_passages_infoId_orderIndex_idx" ON "approved_school_info_passages"("infoId", "orderIndex");

-- AddForeignKey
ALTER TABLE "approved_school_info_passages" ADD CONSTRAINT "approved_school_info_passages_infoId_fkey" FOREIGN KEY ("infoId") REFERENCES "approved_school_info"("id") ON DELETE CASCADE ON UPDATE CASCADE;
