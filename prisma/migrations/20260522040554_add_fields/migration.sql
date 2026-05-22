-- CreateEnum
CREATE TYPE "BusinessType" AS ENUM ('Retailer', 'Distributor', 'Manufacturer', 'Wholesaler', 'Other');

-- AlterTable
ALTER TABLE "B2bCustomer" ADD COLUMN     "address" TEXT,
ADD COLUMN     "businessType" "BusinessType",
ADD COLUMN     "country" TEXT,
ADD COLUMN     "message" TEXT,
ADD COLUMN     "taxId" TEXT;
