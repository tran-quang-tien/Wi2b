import { AppError } from "~/lib/errors/app-error";
import {
  getDefaultFormByShop,
  getRegistrationFormById,
  hasRegistrationFormHandleConflict,
  updateRegistrationFormById,
  updateDefaultFormPublication,
} from "~/models/form.repository.server";
import type { UpdateRegistrationFormInput } from "~/types/form.types";

export async function getFormManagementState(shop: string) {
  try {
    if (!shop) {
      throw new AppError("Shop is required", "BAD_REQUEST", 400);
    }

    return await getDefaultFormByShop(shop);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to load form management state",
      "GET_FORM_MANAGEMENT_STATE_FAILED",
      500,
      error
    );
  }
}

export async function updateFormPublication(shop: string, published: boolean) {
  try {
    if (!shop) {
      throw new AppError("Shop is required", "BAD_REQUEST", 400);
    }

    return await updateDefaultFormPublication(shop, published);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to update form publication status",
      "UPDATE_FORM_PUBLICATION_FAILED",
      500,
      error
    );
  }
}

export async function getRegistrationFormEditorData(shop: string, id: string) {
  try {
    if (!shop || !id) {
      throw new AppError("Shop and form ID are required", "BAD_REQUEST", 400);
    }

    const form = await getRegistrationFormById(shop, id);
    if (!form) {
      throw new AppError("Registration form not found", "NOT_FOUND", 404);
    }

    return form;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to load registration form",
      "GET_REGISTRATION_FORM_FAILED",
      500,
      error
    );
  }
}

export async function updateRegistrationForm(
  shop: string,
  id: string,
  input: UpdateRegistrationFormInput
) {
  try {
    if (!shop || !id) {
      throw new AppError("Shop and form ID are required", "BAD_REQUEST", 400);
    }

    const hasHandleConflict = await hasRegistrationFormHandleConflict(
      shop,
      id,
      input.handle
    );

    if (hasHandleConflict) {
      throw new AppError(
        "A form with this handle already exists",
        "FORM_HANDLE_CONFLICT",
        409,
        { field: "handle" }
      );
    }

    const form = await updateRegistrationFormById(shop, id, input);
    if (!form) {
      throw new AppError("Registration form not found", "NOT_FOUND", 404);
    }

    return form;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      "Failed to update registration form",
      "UPDATE_REGISTRATION_FORM_FAILED",
      500,
      error
    );
  }
}
