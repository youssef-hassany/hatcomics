-- Comments can have up to 4 images. "attachment" stays and holds the first one,
-- which is the only one the mobile app reads; older comments have just that.

-- AlterTable
ALTER TABLE "Comment" ADD COLUMN "attachments" TEXT[] DEFAULT ARRAY[]::TEXT[];
