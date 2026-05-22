import { z } from "zod";
import { REGISTRATION_STATUSES } from "./registration.types";

export const CreateRegistrationSchema = z.object({
  name: z.string().trim().min(1, "Company name is required"),
  email: z.string().trim().email("Invalid email address"),
  address: z.string().trim().optional().default(""),
  country: z.string().trim().optional().default(""),
  taxId: z.string().trim().optional().default(""),
  businessType: z.string().trim().optional().default("Other"),
  firstName: z.string().trim().optional().default(""),
  lastName: z.string().trim().optional().default(""),
  phoneNumber: z.string().trim().optional().default(""),
  message: z.string().trim().optional().default(""),
});

export const UpdateRegistrationSchema = CreateRegistrationSchema;

export const UpdateStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(REGISTRATION_STATUSES),
});

export const BulkStatusSchema = z.object({
  ids: z.array(z.string()).nonempty("No registrations selected"),
  status: z.enum(REGISTRATION_STATUSES),
});

export const BulkDeleteSchema = z.object({
  ids: z.array(z.string()).nonempty("No registrations selected"),
});

export const RegistrationListQuerySchema = z.object({
  query: z.string().optional().default(""),
  status: z.string().optional().default("ALL"),
  page: z.coerce.number().int().positive().optional().default(1),
  sortBy: z.enum(["NAME", "CREATED"]).optional().default("CREATED"),
  sortDirection: z.enum(["ASC", "DESC"]).optional().default("DESC"),
});
