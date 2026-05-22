import { z } from "zod";

export const ToggleEmailActiveSchema = z.object({
  templateId: z.string().min(1, "Template ID is required"),
  active: z.preprocess(
    (val) => val === "true" || val === true,
    z.boolean()
  ),
});

export const EditEmailTemplateSchema = z.object({
  subject: z.string().trim().min(1, "Subject is required"),
  bodyHtml: z.string().trim().min(1, "Body is required"),
  toEmails: z.preprocess(
    (val) => {
      if (typeof val === "string") {
        return val.split(",").map((s) => s.trim()).filter(Boolean);
      }
      return val;
    },
    z.array(z.string().email("Invalid email in To field"))
  ).optional().default([]),
  ccEmails: z.preprocess(
    (val) => {
      if (typeof val === "string") {
        return val.split(",").map((s) => s.trim()).filter(Boolean);
      }
      return val;
    },
    z.array(z.string().email("Invalid email in CC field"))
  ).optional().default([]),
});
