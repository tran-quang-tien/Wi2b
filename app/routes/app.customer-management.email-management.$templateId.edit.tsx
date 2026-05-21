import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";

import { EditEmailPage } from "../features/emails/components/EditEmailPage";
import { mockEmailVariableGroups } from "../features/emails/email-template-definitions";
import { getEmailTemplateDetailByShop } from "../features/emails/services/email-template.service.server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const templateId = params.templateId;

  if (!templateId) {
    throw new Response("Not Found", { status: 404 });
  }

  const template = await getEmailTemplateDetailByShop({
    shop: session.shop,
    templateId,
  });

  if (!template) {
    throw new Response("Not Found", { status: 404 });
  }

  return {
    template,
    variableGroups: mockEmailVariableGroups,
  };
};

export default function EditEmailRoute() {
  const { template, variableGroups } = useLoaderData<typeof loader>();

  return <EditEmailPage template={template} variableGroups={variableGroups} />;
}
