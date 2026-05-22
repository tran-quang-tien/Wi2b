export const STATUS_FILTERS = [
  "ALL",
  "PENDING",
  "APPROVED",
  "REJECTED",
] as const;

export const REGISTRATION_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
] as const;

export const SORT_FIELDS = ["NAME", "CREATED"] as const;
export const SORT_DIRECTIONS = ["ASC", "DESC"] as const;

export type StatusFilter = (typeof STATUS_FILTERS)[number];
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];
export type SortBy = (typeof SORT_FIELDS)[number];
export type SortDirection = (typeof SORT_DIRECTIONS)[number];

export type RegistrationRecord = {
  id: string;
  name: string;
  email: string;
  address: string;
  country: string;
  taxId: string;
  businessType: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  message: string;
  createdAt: string;
  status: RegistrationStatus;
};

export type RegistrationFormValues = Omit<
  RegistrationRecord,
  "id" | "createdAt" | "status"
>;

export type RegistrationFormErrors = Partial<
  Record<keyof RegistrationFormValues, string>
>;

export const EMPTY_REGISTRATION_FORM: RegistrationFormValues = {
  name: "",
  email: "",
  address: "",
  country: "",
  taxId: "",
  businessType: "",
  firstName: "",
  lastName: "",
  phoneNumber: "",
  message: "",
};

export const PAGE_SIZE = 5;
