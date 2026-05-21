import { EmailTemplateType } from "@prisma/client";

import {
  emailTemplateDefinitions,
  getEmailTemplateDefinitionByRouteId,
  type EmailTemplateDetail,
  type EmailTemplateItem,
} from "../email-template-definitions";
import {
  createEmailTemplateSeedIfMissing,
  createMerchantSeedIfMissing,
  findEmailTemplateByShopAndType,
  findEmailTemplatesByShop,
  findOrCreateMerchantByShop,
  findMerchantByShop,
  findSessionShops,
  updateEmailTemplateActiveByShopAndType,
} from "../repositories/email-template.repository.server";

function inferMerchantEmail(shop: string, email?: string | null) {
  if (email && email.includes("@")) {
    return email;
  }

  return `owner@${shop.replace(/[^a-z0-9-]/gi, "-")}.example.com`;
}

function inferMerchantName(shop: string) {
  return shop.replace(".myshopify.com", "");
}

export async function seedEmailTemplatesForShop(args: {
  shop: string;
  merchantEmail?: string | null;
  merchantName?: string | null;
}) {
  const existingMerchant = await findMerchantByShop(args.shop);
  const merchant =
    existingMerchant ??
    (await createMerchantSeedIfMissing(args.shop, {
      email: args.merchantEmail ?? inferMerchantEmail(args.shop),
      name: args.merchantName ?? inferMerchantName(args.shop),
    }));

  const merchantEmail = inferMerchantEmail(args.shop, merchant.email);
  const existingTemplates = await findEmailTemplatesByShop(args.shop);
  const existingTypes = new Set(
    existingTemplates.map((template) => template.type),
  );

  await Promise.all(
    emailTemplateDefinitions
      .filter((definition) => !existingTypes.has(definition.type))
      .map((definition) =>
        createEmailTemplateSeedIfMissing({
          shop: args.shop,
          type: definition.type,
          subject: definition.defaultSubject,
          bodyHtml: definition.defaultBody,
          active:
            definition.type === EmailTemplateType.MERCHANT_NEW_REGISTRATION,
          toEmails:
            definition.type === EmailTemplateType.MERCHANT_NEW_REGISTRATION
              ? [merchantEmail]
              : definition.defaultTestEmail
                ? [definition.defaultTestEmail]
                : [],
          ccEmails: definition.defaultCcEmails,
          schemaVersion: 1,
        }),
      ),
  );
}

export async function seedEmailTemplatesForKnownShops() {
  const sessionShops = await findSessionShops();

  await Promise.all(
    sessionShops.map(({ shop }) =>
      seedEmailTemplatesForShop({
        shop,
      }),
    ),
  );

  return sessionShops.map(({ shop }) => shop);
}

export async function getEmailManagementTemplatesByShop(shop: string) {
  const merchant = await findMerchantByShop(shop);
  const templates = await findEmailTemplatesByShop(shop);

  return emailTemplateDefinitions.map((definition): EmailTemplateItem => {
    const template = templates.find((item) => item.type === definition.type);

    return {
      id: definition.routeId,
      subject: template?.subject ?? definition.defaultSubject,
      recipientLabel: definition.recipientLabel,
      isActive:
        template?.active ??
        definition.type === EmailTemplateType.MERCHANT_NEW_REGISTRATION,
      testEmail:
        definition.defaultTestEmail ??
        merchant?.email ??
        inferMerchantEmail(shop, merchant?.email),
    };
  });
}

export async function getEmailTemplateDetailByShop(args: {
  shop: string;
  templateId: string;
}) {
  const definition = getEmailTemplateDefinitionByRouteId(args.templateId);

  if (!definition) {
    return null;
  }

  const merchant = await findMerchantByShop(args.shop);
  const template = await findEmailTemplateByShopAndType(
    args.shop,
    definition.type,
  );

  const fallbackRecipient = inferMerchantEmail(args.shop, merchant?.email);
  const resolvedTemplate = template ?? {
    subject: definition.defaultSubject,
    bodyHtml: definition.defaultBody,
    active: definition.type === EmailTemplateType.MERCHANT_NEW_REGISTRATION,
    toEmails:
      definition.type === EmailTemplateType.MERCHANT_NEW_REGISTRATION
        ? [fallbackRecipient]
        : definition.defaultTestEmail
          ? [definition.defaultTestEmail]
          : [],
    ccEmails: definition.defaultCcEmails,
  };

  const detail: EmailTemplateDetail = {
    id: definition.routeId,
    subject: resolvedTemplate.subject,
    recipientLabel: definition.recipientLabel,
    isActive: resolvedTemplate.active,
    testEmail:
      definition.defaultTestEmail ?? merchant?.email ?? fallbackRecipient,
    toRecipients:
      resolvedTemplate.toEmails.length > 0
        ? resolvedTemplate.toEmails
        : definition.type === EmailTemplateType.MERCHANT_NEW_REGISTRATION
          ? [fallbackRecipient]
          : definition.defaultTestEmail
            ? [definition.defaultTestEmail]
            : [],
    ccRecipients: resolvedTemplate.ccEmails,
    defaultSubject: definition.defaultSubject,
    defaultBody: definition.defaultBody,
    body: resolvedTemplate.bodyHtml,
  };

  return detail;
}

export async function setEmailTemplateActiveByShop(args: {
  shop: string;
  templateId: string;
  active: boolean;
}) {
  const definition = getEmailTemplateDefinitionByRouteId(args.templateId);

  if (!definition) {
    return null;
  }

  const merchant = await findOrCreateMerchantByShop(args.shop, {
    name: inferMerchantName(args.shop),
    email: inferMerchantEmail(args.shop),
  });
  const existingTemplate = await findEmailTemplateByShopAndType(
    args.shop,
    definition.type,
  );

  if (!existingTemplate) {
    const merchantEmail = inferMerchantEmail(args.shop, merchant.email);

    await createEmailTemplateSeedIfMissing({
      shop: args.shop,
      type: definition.type,
      subject: definition.defaultSubject,
      bodyHtml: definition.defaultBody,
      active: args.active,
      toEmails:
        definition.type === EmailTemplateType.MERCHANT_NEW_REGISTRATION
          ? [merchantEmail]
          : definition.defaultTestEmail
            ? [definition.defaultTestEmail]
            : [],
      ccEmails: definition.defaultCcEmails,
      schemaVersion: 1,
    });

    return {
      shop: args.shop,
      type: definition.type,
      active: args.active,
    };
  }

  return updateEmailTemplateActiveByShopAndType({
    shop: args.shop,
    type: definition.type,
    active: args.active,
  });
}
