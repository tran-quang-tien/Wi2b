// File này cung cấp dữ liệu fallback và factory field mẫu cho form editor
// khi cần preview/kéo thả mà form chưa có questions thật từ DB.
import type { PaletteFieldItem } from "./registration-form-editor.types";

// Danh sách field mẫu dùng cho editor khi form chưa có questions thật từ DB.
// Chỉ dùng ngoài production để test giao diện kéo thả mà không làm bẩn dữ liệu thật.
export const REGISTRATION_FORM_PALETTE_FIELDS = [
  { id: "local-text-line", label: "Text line", type: "text_line" },
  { id: "local-text-response", label: "Text response", type: "text" },
  { id: "local-number", label: "Number", type: "number" },
  { id: "local-email", label: "Email", type: "email" },
  { id: "local-phone-number", label: "Phone number", type: "phone" },
  { id: "local-country", label: "Country", type: "country" },
  { id: "local-radio-button", label: "Radio button", type: "radio" },
  { id: "local-checkbox", label: "Checkbox", type: "checkbox" },
  { id: "local-dropdown", label: "Dropdown", type: "select" },
  { id: "local-file-upload", label: "File upload", type: "file" },
  { id: "local-date-time", label: "Date time", type: "datetime" },
  { id: "local-url", label: "URL", type: "url" },
  {
    id: "local-terms-and-conditions",
    label: "Terms and Conditions",
    type: "terms",
  },
] as const satisfies ReadonlyArray<PaletteFieldItem & { id: string }>;

// Quyết định có bật fallback local hay không.
// Fallback chỉ chạy trong môi trường dev/test và khi form chưa có question nào.
export function shouldUseRegistrationFormEditorFallback(questions: unknown[]) {
  return process.env.NODE_ENV !== "production" && questions.length === 0;
}

// Tạo bản sao field mẫu để UI có thể chỉnh sửa mà không mutate hằng số gốc.
export function getRegistrationFormEditorFallbackQuestions() {
  return REGISTRATION_FORM_PALETTE_FIELDS.map((question) => ({ ...question }));
}

// Tạo question test local từ một field trong palette.
// Chỉ dùng trong fallback mode để test kéo thả an toàn.
export function createRegistrationFormEditorTestQuestion(
  field: PaletteFieldItem,
  id: string,
) {
  return {
    id,
    label: field.label,
    type: field.type,
    placeholder: "Enter",
    required: field.type === "email",
  };
}
