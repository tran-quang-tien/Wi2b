export const STATUS_FILTERS = ["ALL", "PENDING", "APPROVED", "REJECTED"] as const;
export const REGISTRATION_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export const SORT_FIELDS = ["NAME", "CREATED"] as const;
export const SORT_DIRECTIONS = ["ASC", "DESC"] as const;

export type StatusFilter = (typeof STATUS_FILTERS)[number];
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];
export type SortBy = (typeof SORT_FIELDS)[number];
export type SortDirection = (typeof SORT_DIRECTIONS)[number];

export const REGISTRATION_STATUS_TRANSITIONS: Record<
  RegistrationStatus,
  RegistrationStatus[]
> = {
  PENDING: ["APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: ["APPROVED"],
};

export function getRegistrationStatusTransitions(status: RegistrationStatus) {
  return REGISTRATION_STATUS_TRANSITIONS[status];
}

export function canTransitionRegistrationStatus(
  from: RegistrationStatus,
  to: RegistrationStatus,
) {
  return getRegistrationStatusTransitions(from).includes(to);
}

export type RegistrationRecord = {
  id: string;
  name: string;
  company?: string;
  companyName: string;
  email: string;
  phone?: string;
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

export type RegistrationFormValues = {
  companyName: string;
  email: string;
  address: string;
  country: string;
  taxId: string;
  businessType: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  message: string;
};

export type RegistrationFormErrors = Partial<
  Record<keyof RegistrationFormValues, string>
>;

export const EMPTY_REGISTRATION_FORM: RegistrationFormValues = {
  companyName: "",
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
