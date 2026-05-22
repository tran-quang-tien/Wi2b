import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";

import { authenticate } from "~/shopify.server";
import { getEmailTemplateDetailByShop, mockEmailVariableGroups } from "~/services/email-template.service.server";
import { EditEmailPage } from "~/features/emails/EditEmailPage";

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

