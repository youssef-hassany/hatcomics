-- The home feed reads the newest rows of each table, for everyone or for the people you follow.

-- CreateIndex
CREATE INDEX "Post_userId_createdAt_idx" ON "Post"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Comic_createdAt_idx" ON "Comic"("createdAt");

-- CreateIndex
CREATE INDEX "Review_createdAt_idx" ON "Review"("createdAt");

-- CreateIndex
CREATE INDEX "Review_userId_createdAt_idx" ON "Review"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Roadmap_createdAt_idx" ON "Roadmap"("createdAt");

-- CreateIndex
CREATE INDEX "List_createdAt_idx" ON "List"("createdAt");

