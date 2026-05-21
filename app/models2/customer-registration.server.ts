import {
  ApprovalMode,
  BusinessType,
  Prisma,
  SubmissionStatus,
} from "@prisma/client";

import db from "../db.server";
import type {
  RegistrationFormValues,
  RegistrationRecord,
  RegistrationStatus,
} from "../components2/customer-management2/types";
import { canTransitionRegistrationStatus } from "../components2/customer-management2/types";

type CustomerInput = {
  shop: string;
  values: RegistrationFormValues;
  approvalMode?: ApprovalMode;
  formId?: string;
};

type UpdateStatusInput = {
  id: string;
  shop: string;
  status: RegistrationStatus;
};

type BulkUpdateStatusInput = {
  ids: string[];
  shop: string;
  status: RegistrationStatus;
};

type DeleteManyInput = {
  ids: string[];
  shop: string;
};

export class DuplicateCustomerError extends Error {
  field: "email" | "phoneNumber";

  constructor(field: "email" | "phoneNumber") {
    super(
      field === "email"
        ? "A customer with this email already exists for this shop."
        : "A customer with this phone number already exists for this shop.",
    );
    this.name = "DuplicateCustomerError";
    this.field = field;
  }
}

export class InvalidCustomerFieldError extends Error {
  field: keyof Pick<RegistrationFormValues, "businessType">;

  constructor(field: keyof Pick<RegistrationFormValues, "businessType">, message: string) {
    super(message);
    this.name = "InvalidCustomerFieldError";
    this.field = field;
  }
}

export class InvalidRegistrationStatusTransitionError extends Error {
  from: RegistrationStatus;
  to: RegistrationStatus;

  constructor(from: RegistrationStatus, to: RegistrationStatus) {
    super(`Cannot change registration status from ${from} to ${to}.`);
    this.name = "InvalidRegistrationStatusTransitionError";
    this.from = from;
    this.to = to;
  }
}

const ensureMerchant = async (shop: string) =>
  db.merchant.upsert({
    where: { shop },
    update: {},
    create: { shop },
  });

const normalizePhone = (phoneNumber: string) => {
  const normalized = phoneNumber.trim();
  return normalized.length > 0 ? normalized : null;
};

const BUSINESS_TYPES = new Set<string>(Object.values(BusinessType));

const normalizeOptionalString = (value: string) => {
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
};

const normalizeBusinessType = (value: string): BusinessType | null => {
  const normalized = value.trim();

  if (!normalized) {
    return null;
  }

  if (!BUSINESS_TYPES.has(normalized)) {
    throw new InvalidCustomerFieldError(
      "businessType",
      "Please select a valid business type.",
    );
  }

  return normalized as BusinessType;
};

const approvalModeToStatus = (
  approvalMode: ApprovalMode,
): SubmissionStatus =>
  approvalMode === "AUTO" ? "APPROVED" : "PENDING";

const resolveRegistrationStatus = async ({
  shop,
  approvalMode,
  formId,
}: {
  shop: string;
  approvalMode?: ApprovalMode;
  formId?: string;
}) => {
  if (approvalMode && !formId) {
    return {
      formId: null,
      status: approvalModeToStatus(approvalMode),
    };
  }

  const form = formId
    ? await db.registrationForm.findFirst({
        where: { id: formId, shop },
        select: { approval: true, id: true },
      })
    : null;

  if (approvalMode) {
    return {
      formId: form?.id ?? null,
      status: approvalModeToStatus(approvalMode),
    };
  }

  if (!formId) {
    return {
      formId: null,
      status: "PENDING" as SubmissionStatus,
    };
  }

  return {
    formId: form?.id ?? null,
    status: approvalModeToStatus(form?.approval ?? "MANUAL"),
  };
};

const buildDisplayName = (customer: {
  email: string;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
}) => {
  const firstName = customer.firstName?.trim() ?? "";
  const lastName = customer.lastName?.trim() ?? "";
  const fullName = `${firstName} ${lastName}`.trim();

  if (fullName) {
    return fullName;
  }

  return customer.email;
};

const toRegistrationRecord = (
  customer: {
    id: string;
    email: string;
    phone: string | null;
    firstName: string | null;
    lastName: string | null;
    company: string | null;
    address: string | null;
    taxId: string | null;
    country: string | null;
    businessType: BusinessType | null;
    message: string | null;
    status: string;
    createdAt: Date;
  },
): RegistrationRecord => ({
  id: customer.id,
  name: buildDisplayName(customer),
  company: customer.company ?? "",
  companyName: customer.company ?? "",
  email: customer.email,
  phone: customer.phone ?? "",
  address: customer.address ?? "",
  country: customer.country ?? "",
  taxId: customer.taxId ?? "",
  businessType: customer.businessType ?? "",
  firstName: customer.firstName ?? "",
  lastName: customer.lastName ?? "",
  phoneNumber: customer.phone ?? "",
  message: customer.message ?? "",
  createdAt: customer.createdAt.toISOString(),
  status: customer.status as RegistrationStatus,
});

const mapDuplicateError = (error: unknown): never => {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    const targets = Array.isArray(error.meta?.target)
      ? error.meta.target.map(String)
      : [];

    if (targets.includes("phone")) {
      throw new DuplicateCustomerError("phoneNumber");
    }

    if (targets.includes("email")) {
      throw new DuplicateCustomerError("email");
    }

    throw new DuplicateCustomerError("email");
  }

  throw error;
};

export async function listRegistrations(shop: string) {
  await ensureMerchant(shop);

  const customers = await db.b2bCustomer.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
  });

  return customers.map(toRegistrationRecord);
}

export async function getRegistrationById(id: string, shop: string) {
  const customer = await db.b2bCustomer.findFirst({
    where: { id, shop },
  });

  return customer ? toRegistrationRecord(customer) : null;
}

export async function createRegistration({
  shop,
  values,
  approvalMode,
  formId,
}: CustomerInput) {
  await ensureMerchant(shop);

  try {
    const resolvedRegistration = await resolveRegistrationStatus({
      shop,
      approvalMode,
      formId,
    });
    const customer = await db.b2bCustomer.create({
      data: {
        shop,
        email: values.email.trim(),
        phone: normalizePhone(values.phoneNumber),
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        company: normalizeOptionalString(values.companyName),
        address: normalizeOptionalString(values.address),
        taxId: normalizeOptionalString(values.taxId),
        country: normalizeOptionalString(values.country),
        businessType: normalizeBusinessType(values.businessType),
        message: normalizeOptionalString(values.message),
        formId: resolvedRegistration.formId,
        status: resolvedRegistration.status,
        answers: {},
        formSnapshot: {},
        schemaVersion: 1,
      },
    });

    return toRegistrationRecord(customer);
  } catch (error) {
    mapDuplicateError(error);
  }
}

export async function updateRegistration(
  id: string,
  { shop, values }: CustomerInput,
) {
  try {
    const customer = await db.b2bCustomer.updateMany({
      where: { id, shop },
      data: {
        email: values.email.trim(),
        phone: normalizePhone(values.phoneNumber),
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        company: normalizeOptionalString(values.companyName),
        address: normalizeOptionalString(values.address),
        taxId: normalizeOptionalString(values.taxId),
        country: normalizeOptionalString(values.country),
        businessType: normalizeBusinessType(values.businessType),
        message: normalizeOptionalString(values.message),
      },
    });

    if (customer.count === 0) {
      return null;
    }

    return getRegistrationById(id, shop);
  } catch (error) {
    mapDuplicateError(error);
  }
}

export async function updateRegistrationStatus({
  id,
  shop,
  status,
}: UpdateStatusInput) {
  const currentCustomer = await db.b2bCustomer.findFirst({
    where: { id, shop },
    select: { status: true },
  });

  if (!currentCustomer) {
    return null;
  }

  if (
    !canTransitionRegistrationStatus(
      currentCustomer.status as RegistrationStatus,
      status,
    )
  ) {
    throw new InvalidRegistrationStatusTransitionError(
      currentCustomer.status as RegistrationStatus,
      status,
    );
  }

  const result = await db.b2bCustomer.updateMany({
    where: { id, shop },
    data: { status },
  });

  if (result.count === 0) {
    return null;
  }

  return getRegistrationById(id, shop);
}

export async function bulkUpdateRegistrationStatus({
  ids,
  shop,
  status,
}: BulkUpdateStatusInput) {
  if (!ids.length) {
    return 0;
  }

  const currentCustomers = await db.b2bCustomer.findMany({
    where: {
      shop,
      id: { in: ids },
    },
    select: {
      id: true,
      status: true,
    },
  });

  const invalidCustomer = currentCustomers.find(
    (customer) =>
      !canTransitionRegistrationStatus(
        customer.status as RegistrationStatus,
        status,
      ),
  );

  if (invalidCustomer) {
    throw new InvalidRegistrationStatusTransitionError(
      invalidCustomer.status as RegistrationStatus,
      status,
    );
  }

  const result = await db.b2bCustomer.updateMany({
    where: {
      shop,
      id: { in: ids },
    },
    data: { status },
  });

  return result.count;
}

export async function deleteRegistrationFromApp(id: string, shop: string) {
  const result = await db.b2bCustomer.deleteMany({
    where: { id, shop },
  });

  return result.count > 0;
}

export async function deleteRegistrationsFromApp({
  ids,
  shop,
}: DeleteManyInput) {
  if (!ids.length) {
    return 0;
  }

  const result = await db.b2bCustomer.deleteMany({
    where: {
      shop,
      id: { in: ids },
    },
  });

  return result.count;
}
