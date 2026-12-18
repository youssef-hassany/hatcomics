-- Book club thoughts can say which release (issue, volume...) they are about.
-- Optional; deleting the release keeps the thought and clears the link.

-- AlterTable
ALTER TABLE "Post" ADD COLUMN "releaseId" TEXT;

-- CreateIndex
CREATE INDEX "Post_releaseId_idx" ON "Post"("releaseId");

-- AddForeignKey
ALTER TABLE "Post" ADD CONSTRAINT "Post_releaseId_fkey" FOREIGN KEY ("releaseId") REFERENCES "Release"("id") ON DELETE SET NULL ON UPDATE CASCADE;
