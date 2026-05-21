import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  ShouldRevalidateFunction,
} from "react-router";
import { useLoaderData } from "react-router";

import { CustomerManagementSectionShell } from "../components/customer-management/CustomerManagementSectionShell";
import { EmailManagementPage } from "../components/customer-management/EmailManagementPage";
import {
  getEmailManagementTemplatesByShop,
  setEmailTemplateActiveByShop,
} from "../features/emails/email-template.service.server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);

  const templates = await getEmailManagementTemplatesByShop(session.shop);

  return { templates };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent !== "toggle-template-status") {
    return { ok: false };
  }

  const templateId = formData.get("templateId");
  const active = formData.get("active");

  if (typeof templateId !== "string" || typeof active !== "string") {
    return { ok: false };
  }

  await setEmailTemplateActiveByShop({
    shop: session.shop,
    templateId,
    active: active === "true",
  });

  return { ok: true };
};

export const shouldRevalidate: ShouldRevalidateFunction = () => false;

export default function CustomerManagementEmailRoute() {
  const { templates } = useLoaderData<typeof loader>();

  return (
    <CustomerManagementSectionShell>
      <EmailManagementPage templates={templates} />
    </CustomerManagementSectionShell>
  );
}
