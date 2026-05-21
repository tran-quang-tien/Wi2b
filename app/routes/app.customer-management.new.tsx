import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "react-router";
import { redirect, useActionData, useNavigation } from "react-router";

import { CustomerForm } from "../components2/customer-management2/CustomerForm";
import {
  EMPTY_REGISTRATION_FORM,
  type RegistrationFormErrors,
  type RegistrationFormValues,
} from "../components2/customer-management2/types";
import {
  createRegistration,
  DuplicateCustomerError,
  InvalidCustomerFieldError,
} from "../models2/customer-registration.server";
import { authenticate } from "../shopify.server";

type ActionData = {
  ok?: boolean;
  requestId: string;
  toast?: string;
  errors?: RegistrationFormErrors;
  values: RegistrationFormValues;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseFormValues(formData: FormData): RegistrationFormValues {
  return {
    companyName: String(formData.get("companyName") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    address: String(formData.get("address") ?? "").trim(),
    country: String(formData.get("country") ?? "").trim(),
    taxId: String(formData.get("taxId") ?? "").trim(),
    businessType: String(formData.get("businessType") ?? "").trim(),
    firstName: String(formData.get("firstName") ?? "").trim(),
    lastName: String(formData.get("lastName") ?? "").trim(),
    phoneNumber: String(formData.get("phoneNumber") ?? "").trim(),
    message: String(formData.get("message") ?? "").trim(),
  };
}

function validate(values: RegistrationFormValues) {
  const errors: RegistrationFormErrors = {};

  if (!values.email) {
    errors.email = "Email is required.";
  } else if (!emailPattern.test(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.firstName) {
    errors.firstName = "First name is required.";
  }

  if (!values.lastName) {
    errors.lastName = "Last name is required.";
  }

  return errors;
}

function parseApprovalMode(formData: FormData) {
  const approvalMode = formData.get("approvalMode");

  if (approvalMode === "AUTO" || approvalMode === "MANUAL") {
    return approvalMode;
  }

  return undefined;
}

function parseFormId(formData: FormData) {
  const formId = formData.get("formId");
  return typeof formId === "string" && formId ? formId : undefined;
}

export const loader = async ({
  request,
}: LoaderFunctionArgs): Promise<null> => {
  await authenticate.admin(request);
  return null;
};

export const action = async ({
  request,
}: ActionFunctionArgs): Promise<Response> => {
  const { session } = await authenticate.admin(request);

  const formData = await request.formData();
  const values = parseFormValues(formData);
  const errors = validate(values);
  const requestId = `create-customer-${Date.now()}`;

  if (Object.keys(errors).length > 0) {
    return Response.json({
      ok: false,
      requestId,
      toast: "Please fix the highlighted fields.",
      errors,
      values,
    } satisfies ActionData, {
      status: 400,
    });
  }

  try {
    await createRegistration({
      shop: session.shop,
      values,
      approvalMode: parseApprovalMode(formData),
      formId: parseFormId(formData),
    });

    return redirect("/app/customer-management?toast=created");
  } catch (error) {
    if (error instanceof DuplicateCustomerError) {
      const duplicateError = error as DuplicateCustomerError;

      return Response.json(
        {
          ok: false,
          requestId,
          toast: duplicateError.message,
          errors: {
            [duplicateError.field]: duplicateError.message,
          },
          values,
        } satisfies ActionData,
        { status: 400 },
      );
    }

    if (error instanceof InvalidCustomerFieldError) {
      const fieldError = error as InvalidCustomerFieldError;

      return Response.json(
        {
          ok: false,
          requestId,
          toast: fieldError.message,
          errors: {
            [fieldError.field]: fieldError.message,
          },
          values,
        } satisfies ActionData,
        { status: 400 },
      );
    }

    throw error;
  }
};

export default function CustomerManagementNewPage() {
  const actionData = useActionData() as ActionData | undefined;
  const navigation = useNavigation();

  return (
    <s-page heading="Wholesale Registration Form">
      <CustomerForm
        values={actionData?.values ?? EMPTY_REGISTRATION_FORM}
        errors={actionData?.errors}
        submitLabel="Create customer"
        isSubmitting={navigation.state === "submitting"}
      />
    </s-page>
  );
}
