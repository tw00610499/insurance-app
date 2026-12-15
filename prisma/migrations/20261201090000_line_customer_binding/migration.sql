ALTER TABLE "Customer"
  ADD COLUMN "lineUserId" TEXT,
  ADD COLUMN "lineBindingCode" TEXT,
  ADD COLUMN "lineBindingExpiresAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "Customer_lineUserId_key" ON "Customer"("lineUserId");
CREATE UNIQUE INDEX "Customer_lineBindingCode_key" ON "Customer"("lineBindingCode");
