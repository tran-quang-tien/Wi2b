import prisma from "~/db.server";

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
