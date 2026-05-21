import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const emailTemplateDefinitions = [
  {
    type: "MERCHANT_NEW_REGISTRATION",
    defaultSubject: "New B2B customers registered",
    defaultBody: `Your store has a new registration. Here are the details:

- Company Name: {company_name}
- Contact Name: {contact_first_name}{contact_last_name}
- Email: {contact_email}
Please go to Wi2B to review and take action.`,
    defaultToEmails: [],
    defaultCcEmails: [],
    defaultTestEmail: "admin@gmail.com",
  },
  {
    type: "CUSTOMER_FORM_SUBMITTED",
    defaultSubject: "Welcome ! Your registration have been received",
    defaultBody: `Your registration has been received.

We will review your information and contact you soon.`,
    defaultToEmails: [],
    defaultCcEmails: [],
    defaultTestEmail: "abc@gmail.com",
  },
  {
    type: "CUSTOMER_APPROVED",
    defaultSubject: "B2B customer account approved",
    defaultBody: `Your B2B account has been approved.

You can now sign in and start ordering.`,
    defaultToEmails: [],
    defaultCcEmails: [],
    defaultTestEmail: "buyer@example.com",
  },
  {
    type: "CUSTOMER_REJECTED",
    defaultSubject: "B2B customer account rejected",
    defaultBody: `Your B2B registration could not be approved at this time.

Please contact our team if you need more details.`,
    defaultToEmails: [],
    defaultCcEmails: [],
    defaultTestEmail: "buyer@example.com",
  },
];

function inferMerchantEmail(shop, email) {
  if (email && email.includes("@")) {
    return email;
  }

  return `owner@${shop.replace(/[^a-z0-9-]/gi, "-")}.example.com`;
}

function inferMerchantName(shop) {
  return shop.replace(".myshopify.com", "");
}

function getShopArg() {
  const shopArg = process.argv.find((argument) =>
    argument.startsWith("--shop="),
  );

  if (!shopArg) {
    return null;
  }

  return shopArg.replace("--shop=", "").trim();
}

async function seedShop(shop) {
  const existingMerchant = await prisma.merchant.findUnique({
    where: { shop },
    select: {
      shop: true,
      email: true,
    },
  });

  const merchant =
    existingMerchant ??
    (await prisma.merchant.create({
      data: {
        shop,
        isInstalled: true,
        name: inferMerchantName(shop),
        email: inferMerchantEmail(shop),
      },
      select: {
        shop: true,
        email: true,
      },
    }));

  const existingTemplates = await prisma.b2bEmailTemplate.findMany({
    where: { shop },
    select: { type: true },
  });
  const existingTypes = new Set(
    existingTemplates.map((template) => template.type),
  );
  const merchantEmail = inferMerchantEmail(shop, merchant.email);

  for (const definition of emailTemplateDefinitions) {
    if (existingTypes.has(definition.type)) {
      continue;
    }

    await prisma.b2bEmailTemplate.create({
      data: {
        shop,
        type: definition.type,
        subject: definition.defaultSubject,
        bodyHtml: definition.defaultBody,
        active: definition.type === "MERCHANT_NEW_REGISTRATION",
        toEmails:
          definition.type === "MERCHANT_NEW_REGISTRATION"
            ? [merchantEmail]
            : definition.defaultTestEmail
              ? [definition.defaultTestEmail]
              : [],
        ccEmails: definition.defaultCcEmails,
        schemaVersion: 1,
      },
    });
  }
}

async function main() {
  const shop = getShopArg();

  if (shop) {
    await seedShop(shop);
    console.log(`Seeded email templates for shop: ${shop}`);
    return;
  }

  const sessionShops = await prisma.session.findMany({
    select: { shop: true },
    distinct: ["shop"],
    orderBy: { shop: "asc" },
  });

  if (sessionShops.length === 0) {
    console.log(
      "No shops found in Session. Run with --shop=<your-shop.myshopify.com> to seed explicitly.",
    );
    return;
  }

  for (const { shop: sessionShop } of sessionShops) {
    await seedShop(sessionShop);
  }

  console.log(
    `Seeded email templates for shops: ${sessionShops.map(({ shop: sessionShop }) => sessionShop).join(", ")}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
