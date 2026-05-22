import { BusinessType, SubmissionStatus } from "@prisma/client";
import prisma from "~/db.server";
import type { RegistrationRecord, RegistrationFormValues, RegistrationStatus } from "~/types/registration.types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapDbToRecord(db: any): RegistrationRecord {
  return {
    id: db.id,
    name: db.company ?? "",
    email: db.email,
    address: db.address ?? "",
    country: db.country ?? "",
    taxId: db.taxId ?? "",
    businessType: db.businessType ?? "Other",
    firstName: db.firstName ?? "",
    lastName: db.lastName ?? "",
    phoneNumber: db.phone ?? "",
    message: db.message ?? "",
    createdAt: db.createdAt instanceof Date ? db.createdAt.toISOString() : db.createdAt,
    status: (db.status as RegistrationStatus) ?? "PENDING",
  };
}

function parseBusinessType(val: string): BusinessType {
  const allowed: BusinessType[] = ["Retailer", "Distributor", "Manufacturer", "Wholesaler", "Other"];
  if (allowed.includes(val as BusinessType)) {
    return val as BusinessType;
  }
  return "Other";
}

const seedRegistrations = [
  {
    company: "Northwind Supplies",
    email: "orders@northwind.example",
    address: "53 Market Street, Seattle",
    country: "United States",
    taxId: "NW-20394",
    businessType: "Distributor" as BusinessType,
    firstName: "Ava",
    lastName: "Wilson",
    phone: "+1 206 555 0134",
    message: "Interested in wholesale pricing for seasonal inventory.",
    status: "PENDING" as SubmissionStatus,
    createdAt: new Date("2026-05-10T08:15:00.000Z"),
  },
  {
    company: "Blue Ridge Retail",
    email: "contact@blueridge.example",
    address: "208 Cedar Avenue, Denver",
    country: "United States",
    taxId: "BR-77401",
    businessType: "Retailer" as BusinessType,
    firstName: "Mason",
    lastName: "Turner",
    phone: "+1 303 555 0112",
    message: "Need approval before our next buying cycle.",
    status: "APPROVED" as SubmissionStatus,
    createdAt: new Date("2026-05-11T12:00:00.000Z"),
  },
  {
    company: "Canal Street Traders",
    email: "hello@canalstreet.example",
    address: "89 River Road, New York",
    country: "United States",
    taxId: "CS-10220",
    businessType: "Wholesaler" as BusinessType,
    firstName: "Lena",
    lastName: "Nguyen",
    phone: "+1 917 555 0147",
    message: "Looking to onboard three branch buyers.",
    status: "REJECTED" as SubmissionStatus,
    createdAt: new Date("2026-05-12T09:30:00.000Z"),
  },
  {
    company: "Elm & Co.",
    email: "buyers@elmco.example",
    address: "14 Oak Street, Austin",
    country: "United States",
    taxId: "EC-22015",
    businessType: "Other" as BusinessType,
    firstName: "Jules",
    lastName: "Carter",
    phone: "+1 512 555 0199",
    message: "Need tax-exempt review for corporate purchases.",
    status: "PENDING" as SubmissionStatus,
    createdAt: new Date("2026-05-13T14:45:00.000Z"),
  },
  {
    company: "Golden Peak Hospitality",
    email: "procurement@goldenpeak.example",
    address: "77 Summit Lane, Aspen",
    country: "United States",
    taxId: "GP-99301",
    businessType: "Other" as BusinessType,
    firstName: "Noah",
    lastName: "Patel",
    phone: "+1 970 555 0168",
    message: "We are expanding to two new hotel locations.",
    status: "APPROVED" as SubmissionStatus,
    createdAt: new Date("2026-05-14T16:20:00.000Z"),
  },
  {
    company: "Harborline Components",
    email: "salesops@harborline.example",
    address: "302 Dockside Blvd, Portland",
    country: "United States",
    taxId: "HC-51022",
    businessType: "Manufacturer" as BusinessType,
    firstName: "Mia",
    lastName: "Garcia",
    phone: "+1 503 555 0170",
    message: "Please confirm eligibility for recurring monthly orders.",
    status: "PENDING" as SubmissionStatus,
    createdAt: new Date("2026-05-15T11:10:00.000Z"),
  },
  {
    company: "Ivy Wholesale Group",
    email: "admin@ivygroup.example",
    address: "125 Ivy Park, Chicago",
    country: "United States",
    taxId: "IW-61187",
    businessType: "Distributor" as BusinessType,
    firstName: "Zoe",
    lastName: "Martin",
    phone: "+1 312 555 0108",
    message: "Need account approval for regional purchasing managers.",
    status: "PENDING" as SubmissionStatus,
    createdAt: new Date("2026-05-16T07:50:00.000Z"),
  },
];

export async function seedIfEmpty(shop: string) {
  // Ensure merchant exists first
  const merchant = await prisma.merchant.findUnique({
    where: { shop },
  });
  if (!merchant) {
    await prisma.merchant.create({
      data: {
        shop,
        isInstalled: true,
      },
    });
  }

  const count = await prisma.b2bCustomer.count({
    where: { shop },
  });

  if (count === 0) {
    for (const seed of seedRegistrations) {
      await prisma.b2bCustomer.create({
        data: {
          shop,
          ...seed,
        },
      });
    }
  }
}

export async function listRegistrations(shop: string): Promise<RegistrationRecord[]> {
  await seedIfEmpty(shop);

  const customers = await prisma.b2bCustomer.findMany({
    where: { shop },
    select: {
      id: true,
      shop: true,
      email: true,
      phone: true,
      firstName: true,
      lastName: true,
      company: true,
      status: true,
      address: true,
      taxId: true,
      country: true,
      businessType: true,
      message: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return customers.map(mapDbToRecord);
}

export async function getRegistrationById(shop: string, id: string): Promise<RegistrationRecord | null> {
  const customer = await prisma.b2bCustomer.findUnique({
    where: {
      id,
    },
  });

  if (!customer || customer.shop !== shop) {
    return null;
  }

  return mapDbToRecord(customer);
}

export async function createRegistration(shop: string, values: RegistrationFormValues): Promise<RegistrationRecord> {
  // Ensure merchant exists
  await seedIfEmpty(shop);

  const customer = await prisma.b2bCustomer.create({
    data: {
      shop,
      email: values.email,
      phone: values.phoneNumber || null,
      firstName: values.firstName || null,
      lastName: values.lastName || null,
      company: values.name || null,
      address: values.address || null,
      taxId: values.taxId || null,
      country: values.country || null,
      businessType: parseBusinessType(values.businessType),
      message: values.message || null,
      status: "PENDING",
    },
  });

  return mapDbToRecord(customer);
}

export async function updateRegistration(
  shop: string,
  id: string,
  values: RegistrationFormValues
): Promise<RegistrationRecord | null> {
  const existing = await prisma.b2bCustomer.findUnique({
    where: { id },
  });

  if (!existing || existing.shop !== shop) {
    return null;
  }

  const customer = await prisma.b2bCustomer.update({
    where: { id },
    data: {
      email: values.email,
      phone: values.phoneNumber || null,
      firstName: values.firstName || null,
      lastName: values.lastName || null,
      company: values.name || null,
      address: values.address || null,
      taxId: values.taxId || null,
      country: values.country || null,
      businessType: parseBusinessType(values.businessType),
      message: values.message || null,
    },
  });

  return mapDbToRecord(customer);
}

export async function updateRegistrationStatus(
  shop: string,
  id: string,
  status: RegistrationStatus
): Promise<RegistrationRecord | null> {
  const existing = await prisma.b2bCustomer.findUnique({
    where: { id },
  });

  if (!existing || existing.shop !== shop) {
    return null;
  }

  const customer = await prisma.b2bCustomer.update({
    where: { id },
    data: {
      status: status as SubmissionStatus,
    },
  });

  return mapDbToRecord(customer);
}

export async function bulkUpdateRegistrationStatus(
  shop: string,
  ids: string[],
  status: RegistrationStatus
): Promise<void> {
  await prisma.b2bCustomer.updateMany({
    where: {
      shop,
      id: { in: ids },
    },
    data: {
      status: status as SubmissionStatus,
    },
  });
}

export async function deleteRegistrationFromApp(shop: string, id: string): Promise<boolean> {
  const existing = await prisma.b2bCustomer.findUnique({
    where: { id },
  });

  if (!existing || existing.shop !== shop) {
    return false;
  }

  await prisma.b2bCustomer.delete({
    where: { id },
  });

  return true;
}

export async function deleteRegistrationsFromApp(shop: string, ids: string[]): Promise<number> {
  const deleteResult = await prisma.b2bCustomer.deleteMany({
    where: {
      shop,
      id: { in: ids },
    },
  });

  return deleteResult.count;
}
