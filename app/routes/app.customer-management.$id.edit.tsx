import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
} from "react-router";

import { CustomerForm } from "../features/registrations/components/CustomerForm";
import type {
  RegistrationFormErrors,
  RegistrationFormValues,
} from "../features/registrations/types";
import {
  getRegistrationById,
  updateRegistration,
} from "../features/registrations/services/customer-registration.service.server";
import { authenticate } from "../shopify.server";

type LoaderData = {
  values: RegistrationFormValues;
};

type ActionData = {
  errors?: RegistrationFormErrors;
  values: RegistrationFormValues;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseFormValues(formData: FormData): RegistrationFormValues {
  return {
    name: String(formData.get("name") ?? "").trim(),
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
  params,
}: LoaderFunctionArgs): Promise<Response> => {
  await authenticate.admin(request);

  const registration = await getRegistrationById(params.id ?? "");

  if (!registration) {
    throw new Response("Registration not found", { status: 404 });
  }

  return Response.json({
    values: {
      name: registration.name,
      email: registration.email,
      address: registration.address,
      country: registration.country,
      taxId: registration.taxId,
      businessType: registration.businessType,
      firstName: registration.firstName,
      lastName: registration.lastName,
      phoneNumber: registration.phoneNumber,
      message: registration.message,
    },
  } satisfies LoaderData);
};

export const action = async ({
  request,
  params,
}: ActionFunctionArgs): Promise<Response> => {
  await authenticate.admin(request);

  const formData = await request.formData();
  const values = parseFormValues(formData);
  const errors = validate(values);

  if (Object.keys(errors).length > 0) {
    return Response.json({ errors, values } satisfies ActionData, {
      status: 400,
    });
  }

  const updated = await updateRegistration(params.id ?? "", values);

  if (!updated) {
    throw new Response("Registration not found", { status: 404 });
  }

  return redirect(
    "/app/customer-management/registration-management?toast=updated",
  );
};

export default function CustomerManagementEditPage() {
  const { values } = useLoaderData<typeof loader>();
  const actionData = useActionData() as ActionData | undefined;
  const navigation = useNavigation();

  return (
    <s-page heading="Wholesale Registration Form">
      <CustomerForm
        values={actionData?.values ?? values}
        errors={actionData?.errors}
        submitLabel="Save customer"
        isSubmitting={navigation.state === "submitting"}
      />
    </s-page>
  );
}
