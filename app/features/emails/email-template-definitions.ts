import { EmailTemplateType } from "@prisma/client";

export type EmailTemplateItem = {
  id: string;
  subject: string;
  recipientLabel: string;
  isActive: boolean;
  testEmail?: string;
};

export type EmailVariable = {
  token: string;
  description: string;
};

export type EmailVariableGroup = {
  heading: string;
  variables: EmailVariable[];
};

export type EmailTemplateDetail = {
  id: string;
  subject: string;
  recipientLabel: string;
  isActive: boolean;
  testEmail?: string;
  toRecipients: string[];
  ccRecipients: string[];
  defaultSubject: string;
  defaultBody: string;
  body: string;
};

export type EmailTemplateDefinition = {
  routeId: string;
  type: EmailTemplateType;
  recipientLabel: string;
  defaultSubject: string;
  defaultBody: string;
  defaultToEmails: string[];
  defaultCcEmails: string[];
  defaultTestEmail?: string;
};

export const emailTemplateDefinitions: EmailTemplateDefinition[] = [
  {
    routeId: "merchant-new-registration",
    type: EmailTemplateType.MERCHANT_NEW_REGISTRATION,
    recipientLabel: "Store owner (You)",
    defaultSubject: "New B2B customers registered",
    defaultBody: `Your store has a new registration. Here are the details:

- Company Name: {company_name}
- Contact Name: {contact_first_name}{contact_last_name}
- Email: {contact_email}
Please go to Wi2B to review and take action.`,
    defaultToEmails: [],
    defaultCcEmails: [],
    defaultTestEmail: "admin@gmail.com",
  },
  {
    routeId: "customer-form-submitted",
    type: EmailTemplateType.CUSTOMER_FORM_SUBMITTED,
    recipientLabel: "Customers",
    defaultSubject: "Welcome ! Your registration have been received",
    defaultBody: `Your registration has been received.

We will review your information and contact you soon.`,
    defaultToEmails: [],
    defaultCcEmails: [],
    defaultTestEmail: "abc@gmail.com",
  },
  {
    routeId: "customer-approved",
    type: EmailTemplateType.CUSTOMER_APPROVED,
    recipientLabel: "Customers",
    defaultSubject: "B2B customer account approved",
    defaultBody: `Your B2B account has been approved.

You can now sign in and start ordering.`,
    defaultToEmails: [],
    defaultCcEmails: [],
    defaultTestEmail: "buyer@example.com",
  },
  {
    routeId: "customer-rejected",
    type: EmailTemplateType.CUSTOMER_REJECTED,
    recipientLabel: "Customers",
    defaultSubject: "B2B customer account rejected",
    defaultBody: `Your B2B registration could not be approved at this time.

Please contact our team if you need more details.`,
    defaultToEmails: [],
    defaultCcEmails: [],
    defaultTestEmail: "buyer@example.com",
  },
];

export const mockEmailVariableGroups: EmailVariableGroup[] = [
  {
    heading: "Your store",
    variables: [
      {
        token: "{store_name}",
        description: "Name of your store",
      },
      {
        token: "{store_email}",
        description: "Email of your store",
      },
      {
        token: "{store_url}",
        description: "Domain of your store",
      },
    ],
  },
  {
    heading: "Your customer",
    variables: [
      {
        token: "{company_name}",
        description: "Name of company",
      },
      {
        token: "{company_phone}",
        description: "Phone number of company",
      },
      {
        token: "{company_address}",
        description: "Address of company company",
      },
      {
        token: "{company_tax}",
        description: "Tax ID of customer's company",
      },
      {
        token: "{contact_first_name}",
        description: "First name of contacter",
      },
      {
        token: "{contact_last_name}",
        description: "Last name of contacter",
      },
      {
        token: "{contact_email}",
        description: "Email of contacter",
      },
    ],
  },
];

export function getEmailTemplateDefinitionByRouteId(templateId: string) {
  return emailTemplateDefinitions.find(
    (template) => template.routeId === templateId,
  );
}
