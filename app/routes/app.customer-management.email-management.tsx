import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  ShouldRevalidateFunction,
} from "react-router";
import { useLoaderData } from "react-router";

import { authenticate } from "~/shopify.server";
import { getEmailManagementTemplatesByShop, setEmailTemplateActiveByShop } from "~/services/email-template.service.server";
import { CustomerManagementSectionShell } from "~/layouts/CustomerManagementSectionShell";
import { EmailManagementPage } from "~/features/emails/EmailManagementPage";
import { ToggleEmailActiveSchema } from "~/types/email.schema";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const templates = await getEmailManagementTemplatesByShop(session.shop);

  return { templates };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const rawData = Object.fromEntries(await request.formData());

  if (rawData.intent !== "toggle-template-status") {
    return Response.json({ ok: false }, { status: 400 });
  }

  const parsed = ToggleEmailActiveSchema.safeParse(rawData);
  if (!parsed.success) {
    return Response.json(
      { ok: false, errors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const { templateId, active } = parsed.data;

  await setEmailTemplateActiveByShop({
    shop: session.shop,
    templateId,
    active,
  });

  return Response.json({ ok: true });
};

export const shouldRevalidate: ShouldRevalidateFunction = ({
  formAction,
  defaultShouldRevalidate,
}) => {
  if (formAction?.includes("toggle-template-status")) {
    return false;
  }
  return defaultShouldRevalidate;
};

export default function CustomerManagementEmailRoute() {
  const { templates } = useLoaderData<typeof loader>();

  return (
    <CustomerManagementSectionShell>
      <EmailManagementPage templates={templates} />
    </CustomerManagementSectionShell>
  );
}

