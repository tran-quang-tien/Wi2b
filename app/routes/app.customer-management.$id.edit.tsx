import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
} from "react-router";

import { authenticate } from "~/shopify.server";
import {
  getRegistrationById,
  updateRegistration,
} from "~/services/registration.service.server";
import { CustomerForm } from "~/features/registrations/CustomerForm";
import { UpdateRegistrationSchema } from "~/types/registration.schema";
import type {
  RegistrationFormErrors,
  RegistrationFormValues,
} from "~/types/registration.types";

type LoaderData = {
  values: RegistrationFormValues;
};

type ActionData = {
  errors?: RegistrationFormErrors;
  values: RegistrationFormValues;
};

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shopId = session.shop;
  const id = params.id;

  if (!id) {
    throw new Response("Registration ID is required", { status: 400 });
  }

  const registration = await getRegistrationById(shopId, id);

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

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shopId = session.shop;
  const id = params.id;

  if (!id) {
    throw new Response("Registration ID is required", { status: 400 });
  }

  const formData = await request.formData();
  const rawValues = Object.fromEntries(
    formData,
  ) as unknown as RegistrationFormValues;
  const parsed = UpdateRegistrationSchema.safeParse(rawValues);

  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    const errors: RegistrationFormErrors = {};
    for (const [key, messages] of Object.entries(fieldErrors)) {
      if (messages && messages.length > 0) {
        errors[key as keyof RegistrationFormValues] = messages[0];
      }
    }
    return Response.json({ errors, values: rawValues } satisfies ActionData, {
      status: 400,
    });
  }

  await updateRegistration(shopId, id, parsed.data);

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
