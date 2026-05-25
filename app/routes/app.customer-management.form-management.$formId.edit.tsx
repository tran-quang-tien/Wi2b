import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  isRouteErrorResponse,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  useRouteError,
} from "react-router";

import { AppError } from "~/lib/errors/app-error";
import { authenticate } from "~/shopify.server";
import {
  getRegistrationFormEditorData,
  updateRegistrationForm,
} from "~/services/form.service.server";
import { CustomerManagementSectionShell } from "~/layouts/CustomerManagementSectionShell";
import { UpdateRegistrationFormSchema } from "~/types/form.schema";
import type {
  RegistrationFormEditorErrors,
  RegistrationFormEditorData,
} from "~/types/form.types";
import { RegistrationFormEditorPage } from "~/features/forms/form-edit/RegistrationFormEditorPage";

type ActionData = {
  errors?: RegistrationFormEditorErrors;
  values?: RegistrationFormEditorData;
};

function toEditorErrors(
  fieldErrors: Record<string, string[] | undefined>
): RegistrationFormEditorErrors {
  const errors: RegistrationFormEditorErrors = {};

  for (const [key, messages] of Object.entries(fieldErrors)) {
    if (messages?.[0]) {
      errors[key as keyof RegistrationFormEditorErrors] = messages[0];
    }
  }

  return errors;
}

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formId = params.formId;

  if (!formId) {
    throw new Response("Form ID is required", { status: 400 });
  }

  try {
    const form = await getRegistrationFormEditorData(session.shop, formId);
    return { form };
  } catch (error) {
    if (error instanceof AppError && error.status === 404) {
      throw new Response("Registration form not found", { status: 404 });
    }

    throw error;
  }
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formId = params.formId;

  if (!formId) {
    throw new Response("Form ID is required", { status: 400 });
  }

  const formData = await request.formData();
  const rawData = Object.fromEntries(formData);
  const parsed = UpdateRegistrationFormSchema.safeParse(rawData);

  if (!parsed.success) {
    const form = await getRegistrationFormEditorData(session.shop, formId);

    return Response.json(
      {
        errors: toEditorErrors(parsed.error.flatten().fieldErrors),
        values: form,
      } satisfies ActionData,
      { status: 422 }
    );
  }

  try {
    const form = await updateRegistrationForm(session.shop, formId, parsed.data);

    return redirect(
      `/app/customer-management/form-management/${form.id}/edit?saved=1`
    );
  } catch (error) {
    if (error instanceof AppError && error.code === "FORM_HANDLE_CONFLICT") {
      const form = await getRegistrationFormEditorData(session.shop, formId);

      return Response.json(
        {
          errors: { handle: error.message },
          values: form,
        } satisfies ActionData,
        { status: 409 }
      );
    }

    throw error;
  }
};

export function ErrorBoundary() {
  const error = useRouteError();

  if (isRouteErrorResponse(error)) {
    return (
      <CustomerManagementSectionShell>
        <s-page heading="Registration form">
          <s-banner tone="critical">
            {error.status === 404
              ? "Registration form not found."
              : error.statusText}
          </s-banner>
        </s-page>
      </CustomerManagementSectionShell>
    );
  }

  return (
    <CustomerManagementSectionShell>
      <s-page heading="Registration form">
        <s-banner tone="critical">Unable to load registration form.</s-banner>
      </s-page>
    </CustomerManagementSectionShell>
  );
}

export default function RegistrationFormEditRoute() {
  const { form } = useLoaderData<typeof loader>();
  const actionData = useActionData() as ActionData | undefined;
  const navigation = useNavigation();

  return (
    <RegistrationFormEditorPage
      form={actionData?.values ?? form}
      errors={actionData?.errors}
      isSubmitting={navigation.state === "submitting"}
    />
  );
}
