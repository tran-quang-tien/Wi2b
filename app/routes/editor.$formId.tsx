import { AppProvider } from "@shopify/shopify-app-react-router/react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import {
  isRouteErrorResponse,
  redirect,
  useActionData,
  useLoaderData,
  useLocation,
  useNavigation,
  useRouteError,
} from "react-router";

import { AppError } from "~/lib/errors/app-error";
import { verifyStandaloneEditorToken } from "~/lib/standalone-editor-token.server";
import { getRegistrationFormEditorFallbackQuestions } from "~/features/forms/form-edit/registration-form-editor-fallback.utils";
import { RegistrationFormFullScreenPage } from "~/features/forms/form-edit/RegistrationFormFullScreenPage";
import {
  getRegistrationFormEditorData,
  updateRegistrationForm,
} from "~/services/form.service.server";
import { UpdateRegistrationFormSchema } from "~/types/form.schema";
import type {
  RegistrationFormEditorData,
  RegistrationFormEditorErrors,
} from "~/types/form.types";

type ActionData = {
  errors?: RegistrationFormEditorErrors;
  values?: RegistrationFormEditorData;
};

function toEditorErrors(
  fieldErrors: Record<string, string[] | undefined>,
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
  const formId = params.formId;

  if (!formId) {
    throw new Response("Form ID is required", { status: 400 });
  }

  const tokenPayload = verifyStandaloneEditorToken({
    expectedFormId: formId,
    token: new URL(request.url).searchParams.get("token"),
  });

  try {
    const form = await getRegistrationFormEditorData(tokenPayload.shop, formId);
    return { form };
  } catch (error) {
    if (error instanceof AppError && error.status === 404) {
      throw new Response("Registration form not found", { status: 404 });
    }

    throw error;
  }
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const formId = params.formId;
  const currentUrl = new URL(request.url);

  if (!formId) {
    throw new Response("Form ID is required", { status: 400 });
  }

  const tokenPayload = verifyStandaloneEditorToken({
    expectedFormId: formId,
    token: currentUrl.searchParams.get("token"),
  });

  const formData = await request.formData();
  const rawData = Object.fromEntries(formData);
  const parsed = UpdateRegistrationFormSchema.safeParse(rawData);

  if (!parsed.success) {
    const form = await getRegistrationFormEditorData(tokenPayload.shop, formId);

    return Response.json(
      {
        errors: toEditorErrors(parsed.error.flatten().fieldErrors),
        values: form,
      } satisfies ActionData,
      { status: 422 },
    );
  }

  try {
    const form = await updateRegistrationForm(
      tokenPayload.shop,
      formId,
      parsed.data,
    );
    const redirectUrl = new URL(`/editor/${form.id}`, currentUrl.origin);

    currentUrl.searchParams.forEach((value, key) => {
      if (key !== "saved") {
        redirectUrl.searchParams.set(key, value);
      }
    });
    redirectUrl.searchParams.set("saved", "1");

    return redirect(`${redirectUrl.pathname}${redirectUrl.search}`);
  } catch (error) {
    if (error instanceof AppError && error.code === "FORM_HANDLE_CONFLICT") {
      const form = await getRegistrationFormEditorData(tokenPayload.shop, formId);

      return Response.json(
        {
          errors: { handle: error.message },
          values: form,
        } satisfies ActionData,
        { status: 409 },
      );
    }

    throw error;
  }
};

function FullScreenEditorError({ message }: { message: string }) {
  return (
    <AppProvider embedded={false}>
      <div
        style={{
          background: "#ffffff",
          boxSizing: "border-box",
          minHeight: "100vh",
          overflow: "auto",
          padding: "24px",
          width: "100vw",
        }}
      >
        <s-banner tone="critical">{message}</s-banner>
      </div>
    </AppProvider>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();

  if (isRouteErrorResponse(error)) {
    return (
      <FullScreenEditorError
        message={
          error.status === 401 || error.status === 403
            ? "Editor link expired or is invalid. Return to Form Management and open Edit again."
            : error.status === 404
              ? "Registration form not found."
              : error.statusText
        }
      />
    );
  }

  if (error instanceof Response) {
    return (
      <FullScreenEditorError
        message={
          error.status === 404
            ? "Registration form not found."
            : "Editor link expired or is invalid. Return to Form Management and open Edit again."
        }
      />
    );
  }

  return <FullScreenEditorError message="Unable to load registration form." />;
}

export default function RegistrationFormFullScreenRoute() {
  const { form } = useLoaderData<typeof loader>();
  const actionData = useActionData() as ActionData | undefined;
  const location = useLocation();
  const navigation = useNavigation();
  const isHelperMode = new URLSearchParams(location.search).get("helper") === "1";
  const editorForm = actionData?.values ?? form;
  const formWithHelperData =
    isHelperMode && editorForm.questions.length === 0
      ? {
          ...editorForm,
          questions: getRegistrationFormEditorFallbackQuestions(),
        }
      : editorForm;

  return (
    <AppProvider embedded={false}>
      <RegistrationFormFullScreenPage
        form={formWithHelperData}
        errors={actionData?.errors}
        isSubmitting={navigation.state === "submitting"}
      />
    </AppProvider>
  );
}
