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
    });

    return redirect("/app/customer-management?toast=created");
  } catch (error) {
    if (error instanceof DuplicateCustomerError) {
      return Response.json(
        {
          ok: false,
          requestId,
          toast: error.message,
          errors: {
            [error.field]: error.message,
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
