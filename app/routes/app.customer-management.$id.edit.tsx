import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "react-router";
import {
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
} from "react-router";

import { CustomerForm } from "../components2/customer-management2/CustomerForm";
import type {
  RegistrationFormErrors,
  RegistrationFormValues,
} from "../components2/customer-management2/types";
import {
  DuplicateCustomerError,
  getRegistrationById,
  updateRegistration,
} from "../models2/customer-registration.server";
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
  params,
}: LoaderFunctionArgs): Promise<Response> => {
  const { session } = await authenticate.admin(request);

  const registration = await getRegistrationById(params.id ?? "", session.shop);

  if (!registration) {
    throw new Response("Registration not found", { status: 404 });
  }

  return Response.json({
    values: {
      companyName: registration.company ?? "",
      email: registration.email,
      address: registration.address,
      country: registration.country,
      taxId: registration.taxId,
      businessType: registration.businessType,
      firstName: registration.firstName,
      lastName: registration.lastName,
      phoneNumber: registration.phone ?? "",
      message: registration.message,
    },
  } satisfies LoaderData);
};

export const action = async ({
  request,
  params,
}: ActionFunctionArgs): Promise<Response> => {
  const { session } = await authenticate.admin(request);

  const formData = await request.formData();
  const values = parseFormValues(formData);
  const errors = validate(values);

  if (Object.keys(errors).length > 0) {
    return Response.json({ errors, values } satisfies ActionData, {
      status: 400,
    });
  }

  let updated;

  try {
    updated = await updateRegistration(params.id ?? "", {
      shop: session.shop,
      values,
    });
  } catch (error) {
    if (error instanceof DuplicateCustomerError) {
      return Response.json(
        {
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

  if (!updated) {
    throw new Response("Registration not found", { status: 404 });
  }

  return redirect("/app/customer-management?toast=updated");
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
