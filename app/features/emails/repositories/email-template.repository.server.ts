import type { B2bEmailTemplate, Prisma } from "@prisma/client";

import prisma from "../../../db.server";

export async function findMerchantByShop(shop: string) {
  return prisma.merchant.findUnique({
    where: { shop },
    select: {
      id: true,
      shop: true,
      name: true,
      email: true,
      shopOwner: true,
    },
  });
}

export async function findSessionShops() {
  return prisma.session.findMany({
    select: {
      shop: true,
    },
    distinct: ["shop"],
    orderBy: {
      shop: "asc",
    },
  });
}

export async function createMerchantSeedIfMissing(
  shop: string,
  data: {
    name?: string | null;
    email?: string | null;
  },
) {
  return prisma.merchant.create({
    data: {
      shop,
      isInstalled: true,
      name: data.name ?? undefined,
      email: data.email ?? undefined,
    },
    select: {
      id: true,
      shop: true,
      name: true,
      email: true,
      shopOwner: true,
    },
  });
}

export async function findOrCreateMerchantByShop(
  shop: string,
  data: {
    name?: string | null;
    email?: string | null;
  },
) {
  const existingMerchant = await findMerchantByShop(shop);

  if (existingMerchant) {
    return existingMerchant;
  }

  return createMerchantSeedIfMissing(shop, data);
}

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
