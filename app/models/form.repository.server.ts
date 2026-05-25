import type { Prisma } from "@prisma/client";
import { FormStatus } from "@prisma/client";

import prisma from "~/db.server";
import type {
  FormAppearanceAlignment,
  FormAppearanceSection,
  FormAppearanceSettings,
  FormManagementForm,
  RegistrationFormEditorData,
  UpdateRegistrationFormInput,
} from "~/types/form.types";

const DEFAULT_FORM_HANDLE = "b2b-registration";

const FORM_MANAGEMENT_SELECT = {
  id: true,
  formName: true,
  title: true,
  handle: true,
  published: true,
  status: true,
} as const;

const FORM_EDITOR_SELECT = {
  id: true,
  formName: true,
  handle: true,
  status: true,
  published: true,
  template: true,
  title: true,
  subTitle: true,
  ctaButton: true,
  previousButton: true,
  nextButton: true,
  submitMessage: true,
  approval: true,
  exemptTax: true,
  autoTag: true,
  customerTags: true,
  questions: true,
  rules: true,
  appearanceSettings: true,
} as const;

function toFormManagementForm(form: {
  id: string;
  formName: string;
  title: string | null;
  handle: string;
  published: boolean;
  status: FormStatus;
}): FormManagementForm {
  return {
    id: form.id,
    formName: form.formName,
    title: form.title ?? form.formName,
    handle: form.handle,
    published: form.published,
    status: form.status,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function toJsonArray(value: Prisma.JsonValue): unknown[] {
  return Array.isArray(value) ? value : [];
}

function toAlignment(value: unknown): FormAppearanceAlignment {
  if (value === "start" || value === "center" || value === "end") {
    return value;
  }

  return "center";
}

function toAppearanceSection(
  value: unknown,
  fallback: FormAppearanceSection
): FormAppearanceSection {
  if (!isRecord(value)) {
    return fallback;
  }

  return {
    visible:
      typeof value.visible === "boolean" ? value.visible : fallback.visible,
    alignment: toAlignment(value.alignment),
  };
}

function toAppearanceSettings(
  value: Prisma.JsonValue
): FormAppearanceSettings {
  const settings = isRecord(value) ? value : {};

  return {
    ...settings,
    header: toAppearanceSection(settings.header, {
      visible: true,
      alignment: "center",
    }),
    footer: toAppearanceSection(settings.footer, {
      visible: true,
      alignment: "center",
    }),
  };
}

function toFormEditorData(form: {
  id: string;
  formName: string;
  handle: string;
  status: "ACTIVE" | "INACTIVE";
  published: boolean;
  template: "BASIC" | "MULTI_STEP";
  title: string | null;
  subTitle: string | null;
  ctaButton: string;
  previousButton: string;
  nextButton: string;
  submitMessage: string | null;
  approval: "AUTO" | "MANUAL";
  exemptTax: boolean;
  autoTag: boolean;
  customerTags: string[];
  questions: Prisma.JsonValue;
  rules: Prisma.JsonValue;
  appearanceSettings: Prisma.JsonValue;
}): RegistrationFormEditorData {
  return {
    id: form.id,
    formName: form.formName,
    handle: form.handle,
    status: form.status,
    published: form.published,
    template: form.template,
    title: form.title ?? "",
    subTitle: form.subTitle ?? "",
    ctaButton: form.ctaButton,
    previousButton: form.previousButton,
    nextButton: form.nextButton,
    submitMessage: form.submitMessage ?? "",
    approval: form.approval,
    exemptTax: form.exemptTax,
    autoTag: form.autoTag,
    customerTags: form.customerTags,
    questions: toJsonArray(form.questions),
    rules: toJsonArray(form.rules),
    appearanceSettings: toAppearanceSettings(form.appearanceSettings),
  };
}

async function ensureMerchantExists(shop: string) {
  await prisma.merchant.upsert({
    where: { shop },
    update: { isInstalled: true },
    create: {
      shop,
      isInstalled: true,
    },
    select: { shop: true },
  });
}

export async function getDefaultFormByShop(
  shop: string
): Promise<FormManagementForm> {
  await ensureMerchantExists(shop);

  const form = await prisma.registrationForm.upsert({
    where: {
      shop_handle: {
        shop,
        handle: DEFAULT_FORM_HANDLE,
      },
    },
    update: {},
    create: {
      shop,
      formName: "Register to become B2B",
      title: "Wholesale Registration Form",
      subTitle: "Unlock special privilege for B2B customers only",
      handle: DEFAULT_FORM_HANDLE,
    },
    select: FORM_MANAGEMENT_SELECT,
  });

  return toFormManagementForm(form);
}

export async function updateDefaultFormPublication(
  shop: string,
  published: boolean
): Promise<FormManagementForm> {
  await ensureMerchantExists(shop);

  const existingForm = await getDefaultFormByShop(shop);
  const form = await prisma.registrationForm.update({
    where: {
      id: existingForm.id,
      shop,
    },
    data: {
      published,
      status: published ? "ACTIVE" : "INACTIVE",
      lastStatus: existingForm.status,
    },
    select: FORM_MANAGEMENT_SELECT,
  });

  return toFormManagementForm(form);
}

export async function getRegistrationFormById(
  shop: string,
  id: string
): Promise<RegistrationFormEditorData | null> {
  const form = await prisma.registrationForm.findFirst({
    where: { id, shop },
    select: FORM_EDITOR_SELECT,
  });

  return form ? toFormEditorData(form) : null;
}

export async function hasRegistrationFormHandleConflict(
  shop: string,
  id: string,
  handle: string
): Promise<boolean> {
  const conflictingForm = await prisma.registrationForm.findFirst({
    where: {
      shop,
      handle,
      NOT: { id },
    },
    select: { id: true },
  });

  return Boolean(conflictingForm);
}

export async function updateRegistrationFormById(
  shop: string,
  id: string,
  input: UpdateRegistrationFormInput
): Promise<RegistrationFormEditorData | null> {
  const existingForm = await prisma.registrationForm.findFirst({
    where: { id, shop },
    select: { id: true },
  });

  if (!existingForm) {
    return null;
  }

  const {
    title,
    subTitle,
    ctaButton,
    header,
    footer,
    ...otherAppearanceSettings
  } = input.appearanceSettings;
  void title;
  void subTitle;
  void ctaButton;
  void header;
  void footer;

  const appearanceSettings = {
    ...otherAppearanceSettings,
    header: {
      visible: input.headerVisible,
      alignment: input.headerAlignment,
    },
    footer: {
      visible: input.footerVisible,
      alignment: input.footerAlignment,
    },
  } satisfies Prisma.InputJsonObject;

  const updatedForm = await prisma.registrationForm.update({
    where: { id },
    data: {
      formName: input.formName,
      handle: input.handle,
      status: input.status,
      published: input.published,
      template: input.template,
      title: input.title || null,
      subTitle: input.subTitle || null,
      ctaButton: input.ctaButton,
      previousButton: input.previousButton,
      nextButton: input.nextButton,
      submitMessage: input.submitMessage || null,
      approval: input.approval,
      exemptTax: input.exemptTax,
      autoTag: input.autoTag,
      customerTags: input.customerTags,
      questions: input.questions as Prisma.InputJsonArray,
      rules: input.rules as Prisma.InputJsonArray,
      appearanceSettings,
    },
    select: FORM_EDITOR_SELECT,
  });

  return toFormEditorData(updatedForm);
}
