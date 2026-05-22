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
