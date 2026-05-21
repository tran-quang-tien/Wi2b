import type {
  RegistrationFormValues,
  RegistrationRecord,
  RegistrationStatus,
} from "../components2/customer-management2/types";

const seedRegistrations = (): RegistrationRecord[] => [
  {
    id: "reg-1001",
    name: "Northwind Supplies",
    email: "orders@northwind.example",
    address: "53 Market Street, Seattle",
    country: "United States",
    taxId: "NW-20394",
    businessType: "Distributor",
    firstName: "Ava",
    lastName: "Wilson",
    phoneNumber: "+1 206 555 0134",
    message: "Interested in wholesale pricing for seasonal inventory.",
    createdAt: "2026-05-10T08:15:00.000Z",
    status: "PENDING",
  },
  {
    id: "reg-1002",
    name: "Blue Ridge Retail",
    email: "contact@blueridge.example",
    address: "208 Cedar Avenue, Denver",
    country: "United States",
    taxId: "BR-77401",
    businessType: "Retailer",
    firstName: "Mason",
    lastName: "Turner",
    phoneNumber: "+1 303 555 0112",
    message: "Need approval before our next buying cycle.",
    createdAt: "2026-05-11T12:00:00.000Z",
    status: "APPROVED",
  },
  {
    id: "reg-1003",
    name: "Canal Street Traders",
    email: "hello@canalstreet.example",
    address: "89 River Road, New York",
    country: "United States",
    taxId: "CS-10220",
    businessType: "Wholesaler",
    firstName: "Lena",
    lastName: "Nguyen",
    phoneNumber: "+1 917 555 0147",
    message: "Looking to onboard three branch buyers.",
    createdAt: "2026-05-12T09:30:00.000Z",
    status: "REJECTED",
  },
  {
    id: "reg-1004",
    name: "Elm & Co.",
    email: "buyers@elmco.example",
    address: "14 Oak Street, Austin",
    country: "United States",
    taxId: "EC-22015",
    businessType: "Reseller",
    firstName: "Jules",
    lastName: "Carter",
    phoneNumber: "+1 512 555 0199",
    message: "Need tax-exempt review for corporate purchases.",
    createdAt: "2026-05-13T14:45:00.000Z",
    status: "PENDING",
  },
  {
    id: "reg-1005",
    name: "Golden Peak Hospitality",
    email: "procurement@goldenpeak.example",
    address: "77 Summit Lane, Aspen",
    country: "United States",
    taxId: "GP-99301",
    businessType: "Hospitality",
    firstName: "Noah",
    lastName: "Patel",
    phoneNumber: "+1 970 555 0168",
    message: "We are expanding to two new hotel locations.",
    createdAt: "2026-05-14T16:20:00.000Z",
    status: "APPROVED",
  },
  {
    id: "reg-1006",
    name: "Harborline Components",
    email: "salesops@harborline.example",
    address: "302 Dockside Blvd, Portland",
    country: "United States",
    taxId: "HC-51022",
    businessType: "Manufacturer",
    firstName: "Mia",
    lastName: "Garcia",
    phoneNumber: "+1 503 555 0170",
    message: "Please confirm eligibility for recurring monthly orders.",
    createdAt: "2026-05-15T11:10:00.000Z",
    status: "PENDING",
  },
  {
    id: "reg-1007",
    name: "Ivy Wholesale Group",
    email: "admin@ivygroup.example",
    address: "125 Ivy Park, Chicago",
    country: "United States",
    taxId: "IW-61187",
    businessType: "Distributor",
    firstName: "Zoe",
    lastName: "Martin",
    phoneNumber: "+1 312 555 0108",
    message: "Need account approval for regional purchasing managers.",
    createdAt: "2026-05-16T07:50:00.000Z",
    status: "PENDING",
  },
];

let registrations = seedRegistrations();

const sortByCreatedDesc = (items: RegistrationRecord[]) =>
  [...items].sort(
    (left, right) =>
      new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
  );

const buildRegistration = (
  values: RegistrationFormValues,
  overrides: Partial<RegistrationRecord> = {},
): RegistrationRecord => ({
  id: overrides.id ?? `reg-${Math.random().toString(36).slice(2, 10)}`,
  createdAt: overrides.createdAt ?? new Date().toISOString(),
  status: overrides.status ?? "PENDING",
  ...values,
});

export async function listRegistrations() {
  return sortByCreatedDesc(registrations);
}

export async function getRegistrationById(id: string) {
  return registrations.find((registration) => registration.id === id) ?? null;
}

export async function createRegistration(values: RegistrationFormValues) {
  const registration = buildRegistration(values);
  registrations = [registration, ...registrations];
  return registration;
}

export async function updateRegistration(
  id: string,
  values: RegistrationFormValues,
) {
  let updated: RegistrationRecord | null = null;

  registrations = registrations.map((registration) => {
    if (registration.id !== id) {
      return registration;
    }

    updated = buildRegistration(values, {
      id: registration.id,
      createdAt: registration.createdAt,
      status: registration.status,
    });

    return updated;
  });

  return updated;
}

export async function updateRegistrationStatus(
  id: string,
  status: RegistrationStatus,
) {
  let updated: RegistrationRecord | null = null;

  registrations = registrations.map((registration) => {
    if (registration.id !== id) {
      return registration;
    }

    updated = { ...registration, status };
    return updated;
  });

  return updated;
}

export async function bulkUpdateRegistrationStatus(
  ids: string[],
  status: RegistrationStatus,
) {
  const selected = new Set(ids);

  registrations = registrations.map((registration) =>
    selected.has(registration.id)
      ? { ...registration, status }
      : registration,
  );
}

export async function deleteRegistrationFromApp(id: string) {
  const existing = registrations.some((registration) => registration.id === id);
  registrations = registrations.filter((registration) => registration.id !== id);
  return existing;
}

export async function deleteRegistrationsFromApp(ids: string[]) {
  const selected = new Set(ids);
  const removed = registrations.filter((registration) =>
    selected.has(registration.id),
  ).length;
  registrations = registrations.filter(
    (registration) => !selected.has(registration.id),
  );
  return removed;
}
