import { EmailTemplateType } from "@prisma/client";
import type {
  EmailTemplateDetail,
  EmailTemplateItem,
  EmailTemplateDefinition,
  EmailVariableGroup,
} from "~/types/email.types";
import {
  createEmailTemplateSeedIfMissing,
  findEmailTemplateByShopAndType,
  findEmailTemplatesByShop,
  updateEmailTemplateActiveByShopAndType,
  updateEmailTemplateByShopAndType,
} from "~/models/email-template.repository.server";
import {
  findMerchantByShop,
  findOrCreateMerchantByShop,
  findSessionShops,
  createMerchantSeedIfMissing,
} from "~/models/merchant.repository.server";
import { AppError } from "~/lib/errors/app-error";

export const emailTemplateDefinitions: EmailTemplateDefinition[] = [
  {
    routeId: "merchant-new-registration",
    type: EmailTemplateType.MERCHANT_NEW_REGISTRATION,
    recipientLabel: "Store owner (You)",
    defaultSubject: "New B2B customers registered",
    defaultBody: `Your store has a new registration. Here are the details:

- Company Name: {company_name}
- Contact Name: {contact_first_name} {contact_last_name}
- Email: {contact_email}
Please go to Wi2B to review and take action.`,
    defaultToEmails: [],
    defaultCcEmails: [],
    defaultTestEmail: "admin@gmail.com",
  },
  {
    routeId: "customer-form-submitted",
    type: EmailTemplateType.CUSTOMER_FORM_SUBMITTED,
    recipientLabel: "Customers",
    defaultSubject: "Welcome ! Your registration have been received",
    defaultBody: `Your registration has been received.

We will review your information and contact you soon.`,
    defaultToEmails: [],
    defaultCcEmails: [],
    defaultTestEmail: "abc@gmail.com",
  },
  {
    routeId: "customer-approved",
    type: EmailTemplateType.CUSTOMER_APPROVED,
    recipientLabel: "Customers",
    defaultSubject: "B2B customer account approved",
    defaultBody: `Your B2B account has been approved.

You can now sign in and start ordering.`,
    defaultToEmails: [],
    defaultCcEmails: [],
    defaultTestEmail: "buyer@example.com",
  },
  {
    routeId: "customer-rejected",
    type: EmailTemplateType.CUSTOMER_REJECTED,
    recipientLabel: "Customers",
    defaultSubject: "B2B customer account rejected",
    defaultBody: `Your B2B registration could not be approved at this time.

Please contact our team if you need more details.`,
    defaultToEmails: [],
    defaultCcEmails: [],
    defaultTestEmail: "buyer@example.com",
  },
];

export const mockEmailVariableGroups: EmailVariableGroup[] = [
  {
    heading: "Your store",
    variables: [
      {
        token: "{store_name}",
        description: "Name of your store",
      },
      {
        token: "{store_email}",
        description: "Email of your store",
      },
      {
        token: "{store_url}",
        description: "Domain of your store",
      },
    ],
  },
  {
    heading: "Your customer",
    variables: [
      {
        token: "{company_name}",
        description: "Name of company",
      },
      {
        token: "{company_phone}",
        description: "Phone number of company",
      },
      {
        token: "{company_address}",
        description: "Address of company",
      },
      {
        token: "{company_tax}",
        description: "Tax ID of customer's company",
      },
      {
        token: "{contact_first_name}",
        description: "First name of contacter",
      },
      {
        token: "{contact_last_name}",
        description: "Last name of contacter",
      },
      {
        token: "{contact_email}",
        description: "Email of contacter",
      },
    ],
  },
];

export function getEmailTemplateDefinitionByRouteId(templateId: string) {
  return emailTemplateDefinitions.find(
    (template) => template.routeId === templateId,
  );
}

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
  try {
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
  } catch (error) {
    throw new AppError(
      "Failed to seed email templates for shop",
      "SEED_EMAIL_TEMPLATES_FAILED",
      500,
      error
    );
  }
}

export async function seedEmailTemplatesForKnownShops() {
  try {
    const sessionShops = await findSessionShops();

    await Promise.all(
      sessionShops.map(({ shop }) =>
        seedEmailTemplatesForShop({
          shop,
        }),
      ),
    );

    return sessionShops.map(({ shop }) => shop);
  } catch (error) {
    throw new AppError(
      "Failed to seed email templates for known shops",
      "SEED_ALL_EMAIL_TEMPLATES_FAILED",
      500,
      error
    );
  }
}

export async function getEmailManagementTemplatesByShop(shop: string) {
  try {
    // Optimization: run independent queries in parallel using Promise.all
    const [merchant, templates] = await Promise.all([
      findMerchantByShop(shop),
      findEmailTemplatesByShop(shop),
    ]);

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
  } catch (error) {
    throw new AppError(
      "Failed to get email templates",
      "GET_EMAIL_TEMPLATES_FAILED",
      500,
      error
    );
  }
}

export async function getEmailTemplateDetailByShop(args: {
  shop: string;
  templateId: string;
}) {
  try {
    const definition = getEmailTemplateDefinitionByRouteId(args.templateId);

    if (!definition) {
      throw new AppError("Email template definition not found", "NOT_FOUND", 404);
    }

    // Optimization: run independent queries in parallel using Promise.all
    const [merchant, template] = await Promise.all([
      findMerchantByShop(args.shop),
      findEmailTemplateByShopAndType(args.shop, definition.type),
    ]);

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
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to get email template detail",
      "GET_EMAIL_TEMPLATE_DETAIL_FAILED",
      500,
      error
    );
  }
}

export async function setEmailTemplateActiveByShop(args: {
  shop: string;
  templateId: string;
  active: boolean;
}) {
  try {
    const definition = getEmailTemplateDefinitionByRouteId(args.templateId);

    if (!definition) {
      throw new AppError("Email template definition not found", "NOT_FOUND", 404);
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

    return await updateEmailTemplateActiveByShopAndType({
      shop: args.shop,
      type: definition.type,
      active: args.active,
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to set email template status",
      "SET_EMAIL_TEMPLATE_ACTIVE_FAILED",
      500,
      error
    );
  }
}

export async function updateEmailTemplateByShop(args: {
  shop: string;
  templateId: string;
  subject: string;
  bodyHtml: string;
  toEmails?: string[];
  ccEmails?: string[];
}) {
  try {
    const definition = getEmailTemplateDefinitionByRouteId(args.templateId);

    if (!definition) {
      throw new AppError("Email template definition not found", "NOT_FOUND", 404);
    }

    await findOrCreateMerchantByShop(args.shop, {
      name: inferMerchantName(args.shop),
      email: inferMerchantEmail(args.shop),
    });

    const existingTemplate = await findEmailTemplateByShopAndType(
      args.shop,
      definition.type,
    );

    if (!existingTemplate) {
      return await createEmailTemplateSeedIfMissing({
        shop: args.shop,
        type: definition.type,
        subject: args.subject,
        bodyHtml: args.bodyHtml,
        active: definition.type === EmailTemplateType.MERCHANT_NEW_REGISTRATION,
        toEmails: args.toEmails ?? [],
        ccEmails: args.ccEmails ?? [],
        schemaVersion: 1,
      });
    }

    return await updateEmailTemplateByShopAndType({
      shop: args.shop,
      type: definition.type,
      subject: args.subject,
      bodyHtml: args.bodyHtml,
      toEmails: args.toEmails,
      ccEmails: args.ccEmails,
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to update email template",
      "UPDATE_EMAIL_TEMPLATE_FAILED",
      500,
      error
    );
  }
}
