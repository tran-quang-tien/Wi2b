import { z } from "zod";

function parseJsonField(value: string, fallback: unknown) {
  if (!value.trim()) {
    return fallback;
  }

  return JSON.parse(value) as unknown;
}

const JsonArrayStringSchema = z
  .string()
  .transform((value, ctx): unknown[] => {
    try {
      const parsed = parseJsonField(value, []);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "Must be valid JSON.",
      });
      return z.NEVER;
    }

    ctx.addIssue({
      code: "custom",
      message: "Must be a JSON array.",
    });
    return z.NEVER;
  });

const JsonObjectStringSchema = z
  .string()
  .transform((value, ctx): Record<string, unknown> => {
    try {
      const parsed = parseJsonField(value, {});
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "Must be valid JSON.",
      });
      return z.NEVER;
    }

    ctx.addIssue({
      code: "custom",
      message: "Must be a JSON object.",
    });
    return z.NEVER;
  });

export const UpdateFormPublicationSchema = z.object({
  intent: z.literal("update-publication"),
  published: z.enum(["true", "false"]).transform((value) => value === "true"),
});

export const UpdateRegistrationFormSchema = z.object({
  formName: z.string().trim().min(1, "Form name is required").max(120),
  handle: z.string().trim().min(1, "Handle is required").max(120),
  title: z.string().trim().max(200).optional().default(""),
  subTitle: z.string().trim().max(300).optional().default(""),
  ctaButton: z.string().trim().min(1, "CTA button is required").max(80),
  previousButton: z.string().trim().min(1).max(80),
  nextButton: z.string().trim().min(1).max(80),
  submitMessage: z.string().trim().max(500).optional().default(""),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  published: z.enum(["true", "false"]).transform((value) => value === "true"),
  template: z.enum(["BASIC", "MULTI_STEP"]),
  approval: z.enum(["AUTO", "MANUAL"]),
  exemptTax: z.enum(["true", "false"]).transform((value) => value === "true"),
  autoTag: z.enum(["true", "false"]).transform((value) => value === "true"),
  customerTags: z
    .string()
    .transform((value) =>
      value
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
    ),
  questions: JsonArrayStringSchema,
  rules: JsonArrayStringSchema,
  appearanceSettings: JsonObjectStringSchema,
  headerVisible: z
    .enum(["true", "false"])
    .transform((value) => value === "true"),
  headerAlignment: z.enum(["start", "center", "end"]),
  footerVisible: z
    .enum(["true", "false"])
    .transform((value) => value === "true"),
  footerAlignment: z.enum(["start", "center", "end"]),
});
