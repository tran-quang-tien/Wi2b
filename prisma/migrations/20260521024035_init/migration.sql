-- CreateEnum
CREATE TYPE "FormStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "FormTemplate" AS ENUM ('BASIC', 'MULTI_STEP');

-- CreateEnum
CREATE TYPE "ApprovalMode" AS ENUM ('AUTO', 'MANUAL');

-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "EmailTemplateType" AS ENUM ('MERCHANT_NEW_REGISTRATION', 'CUSTOMER_FORM_SUBMITTED', 'CUSTOMER_APPROVED', 'CUSTOMER_REJECTED');

-- CreateEnum
CREATE TYPE "MailStatus" AS ENUM ('QUEUED', 'SENT', 'FAILED');

-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "SubscriptionPlan" AS ENUM ('FREE', 'BASIC', 'PRO', 'ENTERPRISE');

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" TIMESTAMP(3),
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "accountOwner" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT,
    "collaborator" BOOLEAN DEFAULT false,
    "emailVerified" BOOLEAN DEFAULT false,
    "refreshToken" TEXT,
    "refreshTokenExpires" TIMESTAMP(3),

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Merchant" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "shopOwner" TEXT,
    "country" TEXT,
    "timezone" TEXT,
    "isInstalled" BOOLEAN NOT NULL DEFAULT true,
    "installedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uninstalledAt" TIMESTAMP(3),
    "reinstalledAt" TIMESTAMP(3),
    "subscriptionPlan" "SubscriptionPlan" NOT NULL DEFAULT 'FREE',
    "shopifyPlan" TEXT,
    "storefrontAccessToken" TEXT,
    "klaviyoApiKey" TEXT,
    "crispEmails" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "emailCount" INTEGER NOT NULL DEFAULT 0,
    "emailCountResetDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "otherSettings" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Merchant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegistrationForm" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "formName" TEXT NOT NULL,
    "title" TEXT,
    "subTitle" TEXT,
    "status" "FormStatus" NOT NULL DEFAULT 'INACTIVE',
    "published" BOOLEAN NOT NULL DEFAULT false,
    "lastStatus" "FormStatus",
    "template" "FormTemplate" NOT NULL DEFAULT 'BASIC',
    "ctaButton" TEXT NOT NULL DEFAULT 'Submit',
    "previousButton" TEXT NOT NULL DEFAULT 'Previous',
    "nextButton" TEXT NOT NULL DEFAULT 'Next',
    "submitMessage" TEXT,
    "handle" TEXT NOT NULL,
    "pageId" TEXT,
    "approval" "ApprovalMode" NOT NULL DEFAULT 'MANUAL',
    "exemptTax" BOOLEAN NOT NULL DEFAULT false,
    "autoTag" BOOLEAN NOT NULL DEFAULT false,
    "customerTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "questions" JSONB NOT NULL DEFAULT '[]',
    "rules" JSONB NOT NULL DEFAULT '[]',
    "appearanceSettings" JSONB NOT NULL DEFAULT '{}',
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RegistrationForm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "B2bCustomer" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "firstName" TEXT,
    "lastName" TEXT,
    "company" TEXT,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'PENDING',
    "answers" JSONB NOT NULL DEFAULT '[]',
    "formSnapshot" JSONB NOT NULL DEFAULT '{}',
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "shopifyCustomerId" TEXT,
    "formId" TEXT,
    "importBatchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "B2bCustomer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "B2bEmailTemplate" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "type" "EmailTemplateType" NOT NULL,
    "toEmails" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ccEmails" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "subject" TEXT NOT NULL,
    "bodyHtml" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "B2bEmailTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormTranslation" (
    "id" TEXT NOT NULL,
    "formId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FormTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MailLog" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "templateType" "EmailTemplateType" NOT NULL,
    "recipient" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "status" "MailStatus" NOT NULL,
    "provider" TEXT NOT NULL,
    "error" TEXT,
    "customerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MailLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportBatch" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "status" "ImportStatus" NOT NULL,
    "total" INTEGER NOT NULL,
    "successCount" INTEGER NOT NULL DEFAULT 0,
    "failureCount" INTEGER NOT NULL DEFAULT 0,
    "errors" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImportBatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Session_shop_idx" ON "Session"("shop");

-- CreateIndex
CREATE UNIQUE INDEX "Merchant_shop_key" ON "Merchant"("shop");

-- CreateIndex
CREATE INDEX "Merchant_isInstalled_idx" ON "Merchant"("isInstalled");

-- CreateIndex
CREATE INDEX "Merchant_subscriptionPlan_idx" ON "Merchant"("subscriptionPlan");

-- CreateIndex
CREATE INDEX "RegistrationForm_shop_status_idx" ON "RegistrationForm"("shop", "status");

-- CreateIndex
CREATE INDEX "RegistrationForm_shop_published_idx" ON "RegistrationForm"("shop", "published");

-- CreateIndex
CREATE INDEX "RegistrationForm_shop_createdAt_idx" ON "RegistrationForm"("shop", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "RegistrationForm_shop_handle_key" ON "RegistrationForm"("shop", "handle");

-- CreateIndex
CREATE INDEX "B2bCustomer_shop_status_idx" ON "B2bCustomer"("shop", "status");

-- CreateIndex
CREATE INDEX "B2bCustomer_shop_createdAt_idx" ON "B2bCustomer"("shop", "createdAt");

-- CreateIndex
CREATE INDEX "B2bCustomer_formId_idx" ON "B2bCustomer"("formId");

-- CreateIndex
CREATE INDEX "B2bCustomer_shopifyCustomerId_idx" ON "B2bCustomer"("shopifyCustomerId");

-- CreateIndex
CREATE INDEX "B2bCustomer_importBatchId_idx" ON "B2bCustomer"("importBatchId");

-- CreateIndex
CREATE UNIQUE INDEX "B2bCustomer_shop_email_key" ON "B2bCustomer"("shop", "email");

-- CreateIndex
CREATE UNIQUE INDEX "B2bCustomer_shop_phone_key" ON "B2bCustomer"("shop", "phone");

-- CreateIndex
CREATE INDEX "B2bEmailTemplate_shop_active_idx" ON "B2bEmailTemplate"("shop", "active");

-- CreateIndex
CREATE UNIQUE INDEX "B2bEmailTemplate_shop_type_key" ON "B2bEmailTemplate"("shop", "type");

-- CreateIndex
CREATE INDEX "FormTranslation_locale_idx" ON "FormTranslation"("locale");

-- CreateIndex
CREATE UNIQUE INDEX "FormTranslation_formId_locale_key" ON "FormTranslation"("formId", "locale");

-- CreateIndex
CREATE INDEX "MailLog_shop_createdAt_idx" ON "MailLog"("shop", "createdAt");

-- CreateIndex
CREATE INDEX "MailLog_customerId_idx" ON "MailLog"("customerId");

-- CreateIndex
CREATE INDEX "MailLog_templateType_idx" ON "MailLog"("templateType");

-- CreateIndex
CREATE INDEX "MailLog_status_idx" ON "MailLog"("status");

-- CreateIndex
CREATE INDEX "ImportBatch_shop_createdAt_idx" ON "ImportBatch"("shop", "createdAt");

-- CreateIndex
CREATE INDEX "ImportBatch_status_idx" ON "ImportBatch"("status");

-- AddForeignKey
ALTER TABLE "RegistrationForm" ADD CONSTRAINT "RegistrationForm_shop_fkey" FOREIGN KEY ("shop") REFERENCES "Merchant"("shop") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "B2bCustomer" ADD CONSTRAINT "B2bCustomer_shop_fkey" FOREIGN KEY ("shop") REFERENCES "Merchant"("shop") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "B2bCustomer" ADD CONSTRAINT "B2bCustomer_formId_fkey" FOREIGN KEY ("formId") REFERENCES "RegistrationForm"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "B2bCustomer" ADD CONSTRAINT "B2bCustomer_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "B2bEmailTemplate" ADD CONSTRAINT "B2bEmailTemplate_shop_fkey" FOREIGN KEY ("shop") REFERENCES "Merchant"("shop") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormTranslation" ADD CONSTRAINT "FormTranslation_formId_fkey" FOREIGN KEY ("formId") REFERENCES "RegistrationForm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MailLog" ADD CONSTRAINT "MailLog_shop_fkey" FOREIGN KEY ("shop") REFERENCES "Merchant"("shop") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MailLog" ADD CONSTRAINT "MailLog_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "B2bCustomer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportBatch" ADD CONSTRAINT "ImportBatch_shop_fkey" FOREIGN KEY ("shop") REFERENCES "Merchant"("shop") ON DELETE CASCADE ON UPDATE CASCADE;
