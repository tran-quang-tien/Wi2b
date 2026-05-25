import { z } from "zod";

import {
  UpdateFormPublicationSchema,
  UpdateRegistrationFormSchema,
} from "~/types/form.schema";

export type FormPublicationInput = z.infer<typeof UpdateFormPublicationSchema>;
export type UpdateRegistrationFormInput = z.infer<
  typeof UpdateRegistrationFormSchema
>;

export type FormAppearanceAlignment = "start" | "center" | "end";

export type FormAppearanceSection = {
  visible: boolean;
  alignment: FormAppearanceAlignment;
};

export type FormAppearanceSettings = Record<string, unknown> & {
  header: FormAppearanceSection;
  footer: FormAppearanceSection;
};

export type FormManagementForm = {
  id: string;
  formName: string;
  title: string;
  handle: string;
  published: boolean;
  status: "ACTIVE" | "INACTIVE";
};

export type RegistrationFormEditorData = {
  id: string;
  formName: string;
  handle: string;
  status: "ACTIVE" | "INACTIVE";
  published: boolean;
  template: "BASIC" | "MULTI_STEP";
  title: string;
  subTitle: string;
  ctaButton: string;
  previousButton: string;
  nextButton: string;
  submitMessage: string;
  approval: "AUTO" | "MANUAL";
  exemptTax: boolean;
  autoTag: boolean;
  customerTags: string[];
  questions: unknown[];
  rules: unknown[];
  appearanceSettings: FormAppearanceSettings;
};

export type RegistrationFormEditorErrors = Partial<
  Record<keyof UpdateRegistrationFormInput, string>
>;
