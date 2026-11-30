-- Preserve all customers, notes, ratings and purchases. Historical purchases are individual operations.
ALTER TABLE "Customer" ADD COLUMN "privateNote" TEXT NOT NULL DEFAULT '', ADD COLUMN "deletedAt" TIMESTAMP(3);
ALTER TABLE "Purchase" ADD COLUMN "operationId" UUID;
UPDATE "Purchase" SET "operationId" = "id" WHERE "operationId" IS NULL;
ALTER TABLE "Purchase" ALTER COLUMN "operationId" SET NOT NULL;
CREATE INDEX "Purchase_operationId_idx" ON "Purchase"("operationId");
