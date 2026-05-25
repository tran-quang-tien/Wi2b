import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  ShouldRevalidateFunction,
} from "react-router";
import { Outlet, useLoaderData, useLocation } from "react-router";

import { authenticate } from "~/shopify.server";
import { buildStandaloneEditorUrl } from "~/lib/standalone-editor-token.server";
import {
  getFormManagementState,
  getRegistrationFormEditorData,
  updateFormPublication,
} from "~/services/form.service.server";
import { CustomerManagementSectionShell } from "~/layouts/CustomerManagementSectionShell";
import { UpdateFormPublicationSchema } from "~/types/form.schema";
import { FormManagementPage } from "~/features/forms/FormManagementPage";

type ActionData = {
  ok: boolean;
  requestId: string;
  toast: string;
  editorUrl?: string;
  form?: Awaited<ReturnType<typeof updateFormPublication>>;
  errors?: Record<string, string[]>;
};

const jsonResponse = (payload: ActionData, status = 200) =>
  Response.json(payload, { status });

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  if (url.pathname !== "/app/customer-management/form-management") {
    return { form: null };
  }

  const { session } = await authenticate.admin(request);
  const form = await getFormManagementState(session.shop);

  return { form };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shopId = session.shop;
  const formData = await request.formData();
  const rawData = Object.fromEntries(formData);
  const intent = formData.get("intent");
  const requestId = `${String(intent ?? "action")}-${Date.now()}`;

  if (intent === "create-fullscreen-editor-link") {
    const formId = formData.get("formId");
    const helper = formData.get("helper") === "1";

    if (typeof formId !== "string" || formId.trim().length === 0) {
      return jsonResponse(
        {
          ok: false,
          requestId,
          toast: "Invalid editor request.",
          errors: { formId: ["Form ID is required."] },
        },
        422,
      );
    }

    await getRegistrationFormEditorData(shopId, formId);

    return jsonResponse({
      ok: true,
      requestId,
      toast: "Opening editor.",
      editorUrl: buildStandaloneEditorUrl({
        formId,
        helper,
        origin: new URL(request.url).origin,
        shop: shopId,
      }),
    });
  }

  const parsed = UpdateFormPublicationSchema.safeParse(rawData);

  if (!parsed.success) {
    return jsonResponse(
      {
        ok: false,
        requestId,
        toast: "Invalid publication request.",
        errors: parsed.error.flatten().fieldErrors,
      },
      422
    );
  }

  const form = await updateFormPublication(shopId, parsed.data.published);

  return jsonResponse({
    ok: true,
    requestId,
    toast: form.published ? "Form published." : "Form unpublished.",
    form,
  });
};

export const shouldRevalidate: ShouldRevalidateFunction = ({
  formAction,
  defaultShouldRevalidate,
}) => {
  if (formAction?.includes("/customer-management/form-management")) {
    return false;
  }

  return defaultShouldRevalidate;
};

export default function CustomerManagementFormRoute() {
  const location = useLocation();
  const { form } = useLoaderData<typeof loader>();

  if (location.pathname !== "/app/customer-management/form-management") {
    return <Outlet />;
  }

  if (!form) {
    throw new Response("Registration form not found", { status: 404 });
  }

  return (
    <CustomerManagementSectionShell>
      <FormManagementPage form={form} />
    </CustomerManagementSectionShell>
  );
}
