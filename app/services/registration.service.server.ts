import * as repo from "~/models/registration.repository.server";
import { AppError } from "~/lib/errors/app-error";
import type { RegistrationFormValues, RegistrationStatus } from "~/types/registration.types";
import { CreateRegistrationSchema } from "~/types/registration.schema";

export async function listRegistrations(shop: string) {
  try {
    if (!shop) {
      throw new AppError("Shop is required", "BAD_REQUEST", 400);
    }
    return await repo.listRegistrations(shop);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to list customer registrations",
      "LIST_REGISTRATIONS_FAILED",
      500,
      error
    );
  }
}

export async function getRegistrationById(shop: string, id: string) {
  try {
    if (!shop || !id) {
      throw new AppError("Shop and ID are required", "BAD_REQUEST", 400);
    }
    const customer = await repo.getRegistrationById(shop, id);
    if (!customer) {
      throw new AppError("Registration not found", "NOT_FOUND", 404);
    }
    return customer;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to get customer registration",
      "GET_REGISTRATION_FAILED",
      500,
      error
    );
  }
}

export async function createRegistration(shop: string, values: RegistrationFormValues) {
  try {
    if (!shop) {
      throw new AppError("Shop is required", "BAD_REQUEST", 400);
    }
    const parsed = CreateRegistrationSchema.safeParse(values);
    if (!parsed.success) {
      throw new AppError(
        "Invalid registration form values",
        "VALIDATION_ERROR",
        400,
        parsed.error.flatten()
      );
    }
    return await repo.createRegistration(shop, parsed.data);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to create registration",
      "CREATE_REGISTRATION_FAILED",
      500,
      error
    );
  }
}

export async function updateRegistration(
  shop: string,
  id: string,
  values: RegistrationFormValues
) {
  try {
    if (!shop || !id) {
      throw new AppError("Shop and ID are required", "BAD_REQUEST", 400);
    }
    const parsed = CreateRegistrationSchema.safeParse(values);
    if (!parsed.success) {
      throw new AppError(
        "Invalid registration form values",
        "VALIDATION_ERROR",
        400,
        parsed.error.flatten()
      );
    }
    const updated = await repo.updateRegistration(shop, id, parsed.data);
    if (!updated) {
      throw new AppError("Registration not found or unauthorized", "NOT_FOUND", 404);
    }
    return updated;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to update registration",
      "UPDATE_REGISTRATION_FAILED",
      500,
      error
    );
  }
}

export async function updateRegistrationStatus(
  shop: string,
  id: string,
  status: RegistrationStatus
) {
  try {
    if (!shop || !id || !status) {
      throw new AppError("Missing required parameters for status update", "BAD_REQUEST", 400);
    }
    const updated = await repo.updateRegistrationStatus(shop, id, status);
    if (!updated) {
      throw new AppError("Registration not found or unauthorized", "NOT_FOUND", 404);
    }
    return updated;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to update registration status",
      "UPDATE_STATUS_FAILED",
      500,
      error
    );
  }
}

export async function bulkUpdateRegistrationStatus(
  shop: string,
  ids: string[],
  status: RegistrationStatus
) {
  try {
    if (!shop || !ids || !ids.length || !status) {
      throw new AppError("Missing required parameters for bulk status update", "BAD_REQUEST", 400);
    }
    await repo.bulkUpdateRegistrationStatus(shop, ids, status);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to bulk update status",
      "BULK_UPDATE_STATUS_FAILED",
      500,
      error
    );
  }
}

export async function deleteRegistrationFromApp(shop: string, id: string) {
  try {
    if (!shop || !id) {
      throw new AppError("Shop and ID are required", "BAD_REQUEST", 400);
    }
    const success = await repo.deleteRegistrationFromApp(shop, id);
    if (!success) {
      throw new AppError("Registration not found or unauthorized", "NOT_FOUND", 404);
    }
    return success;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to delete registration",
      "DELETE_REGISTRATION_FAILED",
      500,
      error
    );
  }
}

export async function deleteRegistrationsFromApp(shop: string, ids: string[]) {
  try {
    if (!shop || !ids || !ids.length) {
      throw new AppError("Missing parameters for bulk delete", "BAD_REQUEST", 400);
    }
    return await repo.deleteRegistrationsFromApp(shop, ids);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to bulk delete registrations",
      "BULK_DELETE_FAILED",
      500,
      error
    );
  }
}
