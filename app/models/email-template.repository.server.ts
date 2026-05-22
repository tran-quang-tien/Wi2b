import type { B2bEmailTemplate, Prisma } from "@prisma/client";
import prisma from "~/db.server";

export async function createEmailTemplateSeedIfMissing(
  template: Prisma.B2bEmailTemplateUncheckedCreateInput,
) {
  return prisma.b2bEmailTemplate.create({
    data: template,
  });
}

export async function findEmailTemplatesByShop(shop: string) {
  return prisma.b2bEmailTemplate.findMany({
    where: { shop },
    select: {
      shop: true,
      type: true,
      toEmails: true,
      ccEmails: true,
      subject: true,
      bodyHtml: true,
      active: true,
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function findEmailTemplateByShopAndType(
  shop: string,
  type: B2bEmailTemplate["type"],
) {
  return prisma.b2bEmailTemplate.findUnique({
    where: {
      shop_type: {
        shop,
        type,
      },
    },
    select: {
      shop: true,
      type: true,
      toEmails: true,
      ccEmails: true,
      subject: true,
      bodyHtml: true,
      active: true,
    },
  });
}

export async function updateEmailTemplateActiveByShopAndType(args: {
  shop: string;
  type: B2bEmailTemplate["type"];
  active: boolean;
}) {
  return prisma.b2bEmailTemplate.update({
    where: {
      shop_type: {
        shop: args.shop,
        type: args.type,
      },
    },
    data: {
      active: args.active,
    },
    select: {
      shop: true,
      type: true,
      active: true,
    },
  });
}

export async function updateEmailTemplateByShopAndType(args: {
  shop: string;
  type: B2bEmailTemplate["type"];
  subject: string;
  bodyHtml: string;
  toEmails?: string[];
  ccEmails?: string[];
}) {
  return prisma.b2bEmailTemplate.update({
    where: {
      shop_type: {
        shop: args.shop,
        type: args.type,
      },
    },
    data: {
      subject: args.subject,
      bodyHtml: args.bodyHtml,
      toEmails: args.toEmails,
      ccEmails: args.ccEmails,
    },
    select: {
      shop: true,
      type: true,
      subject: true,
      bodyHtml: true,
      toEmails: true,
      ccEmails: true,
      active: true,
    },
  });
}
