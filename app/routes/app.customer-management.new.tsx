import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { redirect, useActionData, useNavigation } from "react-router";

import { authenticate } from "~/shopify.server";
import { createRegistration } from "~/services/registration.service.server";
import { CustomerForm } from "~/features/registrations/CustomerForm";
import { CreateRegistrationSchema } from "~/types/registration.schema";
import { EMPTY_REGISTRATION_FORM } from "~/types/registration.types";
import type {
  RegistrationFormErrors,
  RegistrationFormValues,
} from "~/types/registration.types";

type ActionData = {
  errors?: RegistrationFormErrors;
  values: RegistrationFormValues;
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  return null;
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shopId = session.shop;

  const formData = await request.formData();
  const rawValues = Object.fromEntries(
    formData,
  ) as unknown as RegistrationFormValues;
  const parsed = CreateRegistrationSchema.safeParse(rawValues);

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

  await createRegistration(shopId, parsed.data);

  return redirect(
    "/app/customer-management/registration-management?toast=created",
  );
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
