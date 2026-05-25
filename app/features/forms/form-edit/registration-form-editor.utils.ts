// File này chứa các helper thuần để chuẩn hóa JSON, appearance settings
// và đọc id/label/type từ dữ liệu question linh hoạt của form editor.
import type { FormAppearanceSettings } from "~/types/form.types";

// Chuyển dữ liệu bất kỳ thành JSON đẹp để lưu vào hidden field hoặc textarea editor.
export function toJsonText(value: unknown) {
  return JSON.stringify(value, null, 2);
}

// Tách các phần header/footer/title/button ra khỏi appearanceSettings.
// Phần còn lại được lưu chung để không mất các cấu hình appearance chưa được UI hỗ trợ.
export function toOtherAppearanceSettings(settings: FormAppearanceSettings) {
  const { header, footer, title, subTitle, ctaButton, ...rest } = settings;
  void header;
  void footer;
  void title;
  void subTitle;
  void ctaButton;
  return rest;
}

// Lấy nhãn hiển thị ổn định cho question từ nhiều shape dữ liệu khác nhau.
export function getQuestionLabel(question: unknown, index: number) {
  if (question && typeof question === "object" && !Array.isArray(question)) {
    const record = question as Record<string, unknown>;

    if (typeof record.label === "string" && record.label.trim()) {
      return record.label;
    }

    if (typeof record.name === "string" && record.name.trim()) {
      return record.name;
    }
  }

  return `Question ${index + 1}`;
}

// Lấy id ổn định cho question để chọn, kéo thả và cập nhật đúng field.
export function getQuestionId(question: unknown, index: number) {
  if (question && typeof question === "object" && !Array.isArray(question)) {
    const record = question as Record<string, unknown>;

    if (typeof record.id === "string" && record.id.trim()) {
      return record.id;
    }

    if (typeof record.name === "string" && record.name.trim()) {
      return record.name;
    }
  }

  return String(index);
}

// Tìm question theo id đã chuẩn hóa bởi getQuestionId.
export function getQuestionById(questions: unknown[], id: string) {
  return questions.find(
    (question, index) => getQuestionId(question, index) === id,
  );
}

// Lấy loại field hiển thị, có fallback về text cho dữ liệu thiếu type.
export function getQuestionType(question: unknown) {
  if (question && typeof question === "object" && !Array.isArray(question)) {
    const record = question as Record<string, unknown>;

    if (typeof record.type === "string" && record.type.trim()) {
      return record.type;
    }

    if (typeof record.fieldType === "string" && record.fieldType.trim()) {
      return record.fieldType;
    }
  }

  return "text";
}
